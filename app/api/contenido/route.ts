import { createHmac, timingSafeEqual } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { createClient } from '@/lib/supabase/server'

export const runtime = 'nodejs'
export const maxDuration = 90

const baseVideo = 'https://api.higgsfield.ai'
const imagenes = ['image/jpeg', 'image/png', 'image/webp']

class ErrorContenido extends Error {
  constructor(message: string, readonly estado: number) { super(message) }
}

function texto(form: FormData, campo: string, limite: number) {
  const valor = form.get(campo)
  if (typeof valor !== 'string' || !valor.trim() || valor.length > limite) {
    throw new ErrorContenido('Revisa el texto ingresado antes de generar.', 400)
  }
  return valor.trim()
}

function clave(nombre: string) {
  const valor = process.env[nombre]
  if (!valor) throw new ErrorContenido('Este proveedor todavía requiere configuración en el servidor.', 503)
  return valor
}

async function proveedor(url: string, nombre: string, opciones: RequestInit) {
  const res = await fetch(url, { ...opciones, cache: 'no-store', signal: AbortSignal.timeout(65_000) })
  if (!res.ok) throw new ErrorContenido(`${nombre} rechazó la solicitud (HTTP ${res.status}).`, 502)
  return res
}

function autenticarTrabajo(id: string, usuario: string, credencial: string) {
  return createHmac('sha256', credencial).update(`${usuario}:${id}`).digest()
}

function urlHttps(value: unknown): string {
  if (typeof value !== 'string' || !value.startsWith('https://')) {
    throw new ErrorContenido('El proveedor no devolvió un archivo válido.', 502)
  }
  return value
}

async function imagen(form: FormData, usarMascota: boolean) {
  const archivo = form.get('referencia')
  if (archivo instanceof File && archivo.size > 0) {
    if (!imagenes.includes(archivo.type) || archivo.size > 3_000_000) {
      throw new ErrorContenido('Usa una imagen JPG, PNG o WebP de hasta 3 MB.', 400)
    }
    return { bytes: await archivo.arrayBuffer(), mimeType: archivo.type }
  }
  if (!usarMascota) throw new ErrorContenido('Genera o carga una imagen para animar.', 400)
  const mascota = await readFile(join(process.cwd(), 'public', 'coquito.jpeg'))
  return { bytes: new Uint8Array(mascota).buffer, mimeType: 'image/jpeg' }
}

function archivo(bytes: Buffer | ArrayBuffer, tipo: string) {
  return new Response(new Uint8Array(bytes), { headers: { 'Content-Type': tipo, 'Cache-Control': 'no-store' } })
}

async function vozGemini(guion: string) {
  const res = await proveedor(
    'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent',
    'Gemini',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': clave('GEMINI_IMAGE_API_KEY') },
      body: JSON.stringify({
        contents: [{ parts: [{ text: `Lee únicamente el siguiente guion, con voz femenina alegre, natural y ágil, en español latino.\n${guion}` }] }],
        generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Leda' } } } },
      }),
    },
  )
  const data = await res.json()
  const audio = data.candidates?.[0]?.content?.parts?.find((parte: { inlineData?: unknown }) => parte.inlineData)?.inlineData
  if (!audio?.data || !/^audio\/(?:L16|pcm)/i.test(audio.mimeType ?? '')) {
    throw new ErrorContenido('Gemini no devolvió una locución válida.', 502)
  }
  const pcm = Buffer.from(audio.data, 'base64')
  const frecuencia = Number(/rate=(\d+)/i.exec(audio.mimeType)?.[1] ?? 24000)
  const cabecera = Buffer.alloc(44)
  cabecera.write('RIFF', 0)
  cabecera.writeUInt32LE(36 + pcm.length, 4)
  cabecera.write('WAVEfmt ', 8)
  cabecera.writeUInt32LE(16, 16)
  cabecera.writeUInt16LE(1, 20)
  cabecera.writeUInt16LE(1, 22)
  cabecera.writeUInt32LE(frecuencia, 24)
  cabecera.writeUInt32LE(frecuencia * 2, 28)
  cabecera.writeUInt16LE(2, 32)
  cabecera.writeUInt16LE(16, 34)
  cabecera.write('data', 36)
  cabecera.writeUInt32LE(pcm.length, 40)
  return archivo(Buffer.concat([cabecera, pcm]), 'audio/wav')
}

export async function POST(req: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return Response.json({ error: 'Inicia sesión para abrir el estudio.' }, { status: 401 })

  try {
    if (Number(req.headers.get('content-length')) > 3_200_000) {
      throw new ErrorContenido('La referencia supera el tamaño permitido.', 413)
    }
    const form = await req.formData()
    const accion = form.get('accion')

    if (accion === 'imagen') {
      const apiKey = clave('GEMINI_IMAGE_API_KEY')
      const archivos = form.getAll('referencia')
      if (archivos.length > 3) throw new ErrorContenido('Puedes cargar hasta tres referencias.', 400)
      const referencias = archivos.length
        ? await Promise.all(archivos.map(archivo => {
          const referencia = new FormData()
          referencia.set('referencia', archivo)
          return imagen(referencia, false)
        }))
        : [await imagen(form, true)]
      const res = await proveedor(
        'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent',
        'Gemini',
        {
          method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
          body: JSON.stringify({
            contents: [{ parts: [
              { text: texto(form, 'prompt', 2500) },
              ...referencias.map(referencia => ({
                inlineData: { mimeType: referencia.mimeType, data: Buffer.from(referencia.bytes).toString('base64') },
              })),
            ] }],
            generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: '9:16' } },
          }),
        },
      )
      const data = await res.json() as { candidates?: { content?: { parts?: { inlineData?: { data: string; mimeType: string } }[] } }[] }
      const salida = data.candidates?.[0]?.content?.parts?.find(parte => parte.inlineData)?.inlineData
      if (!salida?.data || !imagenes.includes(salida.mimeType)) throw new ErrorContenido('Gemini no devolvió una imagen.', 502)
      return archivo(Buffer.from(salida.data, 'base64'), salida.mimeType)
    }

    if (accion === 'voz') {
      const guion = texto(form, 'guion', 600)
      if (!form.get('voz')) return await vozGemini(guion)
      const apiKey = clave('ELEVENLABS_API_KEY')
      const voz = texto(form, 'voz', 80)
      if (!/^[a-zA-Z0-9_-]+$/.test(voz)) throw new ErrorContenido('Revisa el ID de la voz de ElevenLabs.', 400)
      const res = await proveedor(`https://api.elevenlabs.io/v1/text-to-speech/${voz}?output_format=mp3_44100_128`, 'ElevenLabs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'xi-api-key': apiKey },
        body: JSON.stringify({ text: guion, model_id: 'eleven_multilingual_v2' }),
      })
      return archivo(await res.arrayBuffer(), 'audio/mpeg')
    }

    if (accion !== 'video' && accion !== 'estado' && accion !== 'archivo-video') throw new ErrorContenido('Acción de contenido desconocida.', 400)
    const credencial = clave('HF_CREDENTIALS')
    const headers = { 'Content-Type': 'application/json', Authorization: `Key ${credencial}` }
    if (accion === 'estado' || accion === 'archivo-video') {
      const id = texto(form, 'id', 120)
      const firma = Buffer.from(texto(form, 'firma', 64), 'hex')
      const esperada = autenticarTrabajo(id, user.id, credencial)
      if (!/^[a-zA-Z0-9_-]+$/.test(id) || firma.length !== esperada.length || !timingSafeEqual(firma, esperada)) {
        throw new ErrorContenido('No tienes acceso a esta generación.', 403)
      }
      const data = await (await proveedor(`${baseVideo}/requests/${id}/status`, 'Higgsfield', { headers })).json()
      if (accion === 'archivo-video') {
        if (data.status !== 'completed') throw new ErrorContenido('La animación aún no está disponible.', 409)
        const resultado = await proveedor(urlHttps(data.video?.url), 'Higgsfield', { redirect: 'error' })
        return new Response(resultado.body, { headers: { 'Content-Type': 'video/mp4', 'Cache-Control': 'no-store' } })
      }
      return Response.json({
        estado: data.status,
        ...(data.status === 'completed' && { url: urlHttps(data.video?.url) }),
      })
    }

    const referencia = await imagen(form, false)
    const prompt = texto(form, 'prompt', 2500)
    const subida = await (await proveedor(`${baseVideo}/files/generate-upload-url`, 'Higgsfield', {
      method: 'POST', headers, body: JSON.stringify({ content_type: referencia.mimeType }),
    })).json()
    await proveedor(urlHttps(subida.upload_url), 'Higgsfield', {
      method: 'PUT', headers: { ...subida.upload_headers, 'Content-Type': referencia.mimeType }, body: referencia.bytes,
    })
    const trabajo = await (await proveedor(`${baseVideo}/higgsfield/cinema-studio/4.0`, 'Higgsfield', {
      method: 'POST', headers,
      body: JSON.stringify({
        prompt: `Respeta la identidad de Coqueros y conserva los elementos de marca visibles en la referencia. Mantén movimiento hasta el último fotograma. Evita texto nuevo en el video. Dirección de la toma: ${prompt}`,
        image_urls: [urlHttps(subida.public_url)], duration: 5, aspect_ratio: '9:16',
        resolution: '720p', generate_audio: false,
      }),
    })).json()
    if (typeof trabajo.request_id !== 'string' || !/^[a-zA-Z0-9_-]{1,120}$/.test(trabajo.request_id)) {
      throw new ErrorContenido('Higgsfield no devolvió un identificador de trabajo.', 502)
    }
    return Response.json({ id: trabajo.request_id, firma: autenticarTrabajo(trabajo.request_id, user.id, credencial).toString('hex') })
  } catch (error) {
    return error instanceof ErrorContenido
      ? Response.json({ error: error.message }, { status: error.estado })
      : Response.json({ error: 'No se pudo completar la solicitud de contenido.' }, { status: 502 })
  }
}
