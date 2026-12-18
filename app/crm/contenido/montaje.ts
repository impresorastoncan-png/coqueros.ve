export function formatoMontaje() {
  if (typeof MediaRecorder === 'undefined') return undefined
  return ['video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus']
    .find(tipo => MediaRecorder.isTypeSupported(tipo))
}

export async function montarVideo(clip: Blob, voz: Blob, contexto: AudioContext, formato: string, llamada: string) {
  const url = URL.createObjectURL(clip)
  const video = document.createElement('video')
  video.muted = true
  video.playsInline = true
  const destino = contexto.createMediaStreamDestination()
  const lienzo = document.createElement('canvas')
  lienzo.width = 720
  lienzo.height = 1280
  const dibujo = lienzo.getContext('2d')
  let pista: MediaStream | undefined
  let cuadro = 0
  let grabador: MediaRecorder | undefined

  try {
    const cargado = new Promise<void>((resolve, reject) => {
      video.onloadeddata = () => resolve()
      video.onerror = () => reject(new Error('No se pudo leer la animación.'))
    })
    video.src = url
    const [, audio] = await Promise.all([cargado, contexto.decodeAudioData(await voz.arrayBuffer())])
    if (!dibujo || !lienzo.captureStream || !Number.isFinite(video.duration) || video.duration <= 0) {
      throw new Error('El navegador no puede montar esta animación.')
    }
    const locucion = contexto.createBufferSource()
    const duracionReel = 8
    video.playbackRate = video.duration / duracionReel
    locucion.buffer = audio
    locucion.playbackRate.value = Math.max(1, audio.duration / (duracionReel - .18))
    if (locucion.playbackRate.value > 1.6) throw new Error('La locución es larga para la animación. Acorta el guion y vuelve a montar.')
    locucion.connect(destino)

    function pintar() {
      if (!dibujo) return
      const relacion = Math.max(lienzo.width / video.videoWidth, lienzo.height / video.videoHeight)
      const ancho = video.videoWidth * relacion
      const alto = video.videoHeight * relacion
      dibujo.drawImage(video, (lienzo.width - ancho) / 2, (lienzo.height - alto) / 2, ancho, alto)
      if (llamada && video.currentTime >= video.duration * (duracionReel - 2) / duracionReel) {
        dibujo.fillStyle = '#133c26'
        dibujo.fillRect(44, 1010, 632, 100)
        dibujo.fillStyle = '#ffffff'
        dibujo.font = 'bold 36px sans-serif'
        dibujo.textAlign = 'center'
        dibujo.textBaseline = 'middle'
        dibujo.fillText(llamada, 360, 1060, 590)
      }
      cuadro = requestAnimationFrame(pintar)
    }
    pintar()

    pista = lienzo.captureStream(30)
    const salida = new MediaStream([...pista.getVideoTracks(), ...destino.stream.getAudioTracks()])
    grabador = new MediaRecorder(salida, { mimeType: formato, videoBitsPerSecond: 3_000_000 })
    const fragmentos: Blob[] = []
    const terminado = new Promise<Blob>((resolve, reject) => {
      grabador!.ondataavailable = e => { if (e.data.size) fragmentos.push(e.data) }
      grabador!.onerror = () => { video.pause(); reject(new Error('No se pudo grabar el montaje.')) }
      grabador!.onstop = () => resolve(new Blob(fragmentos, { type: grabador!.mimeType.split(';')[0] }))
      video.onended = () => { if (grabador?.state === 'recording') grabador.stop() }
      video.onerror = () => { if (grabador?.state === 'recording') grabador.stop(); reject(new Error('La animación se interrumpió.')) }
    })
    const reproduccion = video.play()
    grabador.start()
    locucion.start(contexto.currentTime + .08)
    await reproduccion
    const resultado = await terminado
    if (!resultado.size) throw new Error('El montaje quedó vacío.')
    return resultado
  } finally {
    cancelAnimationFrame(cuadro)
    video.pause()
    if (grabador?.state === 'recording') grabador.stop()
    pista?.getTracks().forEach(track => track.stop())
    destino.stream.getTracks().forEach(track => track.stop())
    URL.revokeObjectURL(url)
  }
}
