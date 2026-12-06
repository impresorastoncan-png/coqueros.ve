ALTER TABLE aliados ADD COLUMN IF NOT EXISTS rif text, ADD COLUMN IF NOT EXISTS razon_social text;
ALTER TABLE ventas
  ADD COLUMN IF NOT EXISTS estado_pago text NOT NULL DEFAULT 'pagada' CHECK (estado_pago IN ('pendiente','parcial','pagada')),
  ADD COLUMN IF NOT EXISTS monto_pagado numeric(10,2);

CREATE SEQUENCE IF NOT EXISTS notas_entrega_numero_seq START 1;
GRANT USAGE ON SEQUENCE notas_entrega_numero_seq TO authenticated;
CREATE TABLE IF NOT EXISTS notas_entrega (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  numero integer NOT NULL UNIQUE DEFAULT nextval('notas_entrega_numero_seq'),
  tipo text NOT NULL CHECK (tipo IN ('consignacion','liquidacion','venta-directa')),
  estado text NOT NULL DEFAULT 'emitida' CHECK (estado IN ('borrador','emitida','anulada')),
  fecha date NOT NULL DEFAULT current_date,
  aliado_id uuid REFERENCES aliados(id) ON DELETE SET NULL,
  venta_id uuid REFERENCES ventas(id) ON DELETE SET NULL,
  cliente_nombre text NOT NULL,
  cliente_rif text,
  cliente_direccion text,
  cliente_telefono text,
  cliente_correo text,
  subtotal numeric(10,2) NOT NULL DEFAULT 0,
  total numeric(10,2) NOT NULL DEFAULT 0,
  notas text,
  recibido_por text,
  recibido_ci text,
  firma_data_url text,
  firmado_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
CREATE TABLE IF NOT EXISTS nota_entrega_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nota_entrega_id uuid NOT NULL REFERENCES notas_entrega(id) ON DELETE CASCADE,
  producto_id uuid REFERENCES productos(id) ON DELETE SET NULL,
  descripcion text NOT NULL,
  cantidad numeric(10,2) NOT NULL,
  precio_unit numeric(10,2) NOT NULL DEFAULT 0,
  subtotal numeric(10,2) GENERATED ALWAYS AS (ROUND(cantidad * precio_unit, 2)) STORED,
  stock_anterior numeric(10,2),
  conteo_actual numeric(10,2),
  merma numeric(10,2) DEFAULT 0,
  reposicion numeric(10,2) DEFAULT 0,
  created_at timestamptz DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS notas_entrega_venta_activa ON notas_entrega(venta_id) WHERE estado <> 'anulada';
CREATE INDEX IF NOT EXISTS nota_entrega_items_nota_idx ON nota_entrega_items(nota_entrega_id);
CREATE INDEX IF NOT EXISTS notas_entrega_aliado_fecha_idx ON notas_entrega(aliado_id, fecha DESC);
ALTER TABLE notas_entrega ENABLE ROW LEVEL SECURITY;
ALTER TABLE nota_entrega_items ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON notas_entrega, nota_entrega_items TO authenticated;
DROP POLICY IF EXISTS auth_all ON notas_entrega;
DROP POLICY IF EXISTS auth_all ON nota_entrega_items;
CREATE POLICY auth_all ON notas_entrega FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY auth_all ON nota_entrega_items FOR ALL TO authenticated USING (true) WITH CHECK (true);
DROP TRIGGER IF EXISTS notas_entrega_updated_at ON notas_entrega;
CREATE TRIGGER notas_entrega_updated_at BEFORE UPDATE ON notas_entrega FOR EACH ROW EXECUTE FUNCTION set_updated_at();
ALTER TABLE cobros
  ADD COLUMN IF NOT EXISTS venta_id uuid REFERENCES ventas(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS nota_entrega_id uuid REFERENCES notas_entrega(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS referencia text,
  ADD COLUMN IF NOT EXISTS solicitud_id uuid;
CREATE UNIQUE INDEX IF NOT EXISTS cobros_solicitud_idx ON cobros(solicitud_id);
CREATE INDEX IF NOT EXISTS cobros_venta_idx ON cobros(venta_id);

CREATE OR REPLACE FUNCTION sync_caja_venta()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  ingreso numeric := COALESCE(NEW.monto_total, 0);
  reserva numeric := COALESCE(NEW.costo_total, 0);
BEGIN
  DELETE FROM caja_movimientos WHERE venta_id = NEW.id AND origen = 'venta-auto';
  IF NEW.estado_pago = 'pendiente' THEN RETURN NEW; END IF;
  IF NEW.estado_pago = 'parcial' THEN
    ingreso := COALESCE(NEW.monto_pagado, 0);
    IF ingreso <= 0 THEN RETURN NEW; END IF;
    reserva := ROUND(reserva * ingreso / NULLIF(NEW.monto_total, 0), 2);
  END IF;
  IF ingreso > 0 THEN
    INSERT INTO caja_movimientos (fecha,tipo,categoria,monto,metodo_pago,descripcion,venta_id,origen)
    VALUES (NEW.fecha,'ingreso','venta',ingreso,NEW.metodo_pago,'Venta #' || left(NEW.id::text,8),NEW.id,'venta-auto');
  END IF;
  IF reserva > 0 THEN
    INSERT INTO caja_movimientos (fecha,tipo,categoria,monto,descripcion,venta_id,origen)
    VALUES (NEW.fecha,'egreso','materia-prima',reserva,'Fondo restock auto (venta #' || left(NEW.id::text,8) || ')',NEW.id,'venta-auto');
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION fase3_registrar_cobro(
  p_venta uuid, p_monto numeric, p_metodo text, p_referencia text, p_fecha date, p_solicitud uuid
) RETURNS uuid LANGUAGE plpgsql SET search_path = public AS $$
DECLARE
  v ventas%ROWTYPE;
  nota uuid;
  acumulado numeric;
BEGIN
  SELECT * INTO STRICT v FROM ventas WHERE id = p_venta FOR UPDATE;
  SELECT id INTO nota FROM notas_entrega WHERE venta_id = v.id AND estado <> 'anulada';
  IF EXISTS (SELECT 1 FROM cobros WHERE solicitud_id = p_solicitud AND venta_id = v.id) THEN RETURN nota; END IF;
  IF p_metodo IS NULL OR p_metodo NOT IN ('efectivo-usd','efectivo-bs','transferencia','pago-movil','zelle','binance','otro') THEN
    RAISE EXCEPTION 'Selecciona un método de pago válido.';
  END IF;
  IF p_fecha IS NULL OR p_monto IS NULL OR p_monto::text IN ('NaN','Infinity','-Infinity')
      OR p_monto <> ROUND(p_monto,2) OR p_monto <= 0 OR v.estado_pago = 'pagada'
      OR p_monto > COALESCE(v.monto_total,0) - COALESCE(v.monto_pagado,0) THEN
    RAISE EXCEPTION 'El monto debe ser positivo y no superar el saldo pendiente.';
  END IF;
  INSERT INTO cobros(venta_id,aliado_id,nota_entrega_id,monto,metodo,referencia,fecha,estado,solicitud_id)
  VALUES(v.id,v.aliado_id,nota,p_monto,p_metodo,NULLIF(BTRIM(p_referencia),''),p_fecha::timestamp AT TIME ZONE 'America/Caracas','pagada',p_solicitud);
  SELECT SUM(monto) INTO acumulado FROM cobros WHERE venta_id = v.id AND estado = 'pagada';
  UPDATE ventas SET monto_pagado = acumulado, metodo_pago = p_metodo,
    estado_pago = CASE WHEN acumulado >= monto_total THEN 'pagada' ELSE 'parcial' END
  WHERE id = v.id;
  RETURN nota;
END;
$$;

CREATE OR REPLACE FUNCTION fase3_operacion(p jsonb)
RETURNS uuid LANGUAGE plpgsql SET search_path = public AS $$
DECLARE
  modalidad text := p->>'tipo';
  nota uuid := (p->>'solicitud')::uuid;
  cliente aliados%ROWTYPE;
  contacto contactos%ROWTYPE;
  venta ventas%ROWTYPE;
  producto productos%ROWTYPE;
  fila jsonb;
  lineas jsonb := '[]';
  fecha_operacion date := COALESCE((p->>'fecha')::date,(now() AT TIME ZONE 'America/Caracas')::date);
  previo numeric;
  conteo numeric;
  perdida numeric;
  repuesto numeric;
  cantidad_linea numeric;
  precio numeric;
  bodega numeric;
  saldo numeric;
  vendidas numeric := 0;
  importe numeric;
  metodo text := p->>'metodo';
  items jsonb := p->'items';
BEGIN
  IF modalidad IS NULL OR modalidad NOT IN ('consignacion','liquidacion','venta-directa') THEN
    RAISE EXCEPTION 'Modalidad inválida.';
  END IF;
  IF p->>'ventaId' IS NOT NULL AND modalidad <> 'venta-directa' THEN
    RAISE EXCEPTION 'La venta existente solo puede usarse para emitir su nota.';
  END IF;
  IF modalidad = 'liquidacion' AND COALESCE(p->>'estadoPago','') NOT IN ('pendiente','pagada') THEN
    RAISE EXCEPTION 'Selecciona el estado de cobro de la liquidación.';
  END IF;
  IF p->>'ventaId' IS NOT NULL THEN
    SELECT * INTO STRICT venta FROM ventas WHERE id = (p->>'ventaId')::uuid FOR UPDATE;
    SELECT id INTO nota FROM notas_entrega WHERE venta_id = venta.id AND estado <> 'anulada';
    IF FOUND THEN RETURN nota; END IF;
    nota := gen_random_uuid();
    fecha_operacion := venta.fecha;
    SELECT COALESCE(jsonb_agg(to_jsonb(i) ORDER BY i.created_at,i.id),'[]') INTO items FROM venta_items i WHERE venta_id = venta.id;
  END IF;
  IF COALESCE(venta.aliado_id,(p->>'aliadoId')::uuid) IS NOT NULL THEN
    SELECT * INTO STRICT cliente FROM aliados WHERE id = COALESCE(venta.aliado_id,(p->>'aliadoId')::uuid) FOR UPDATE;
    SELECT * INTO contacto FROM contactos WHERE aliado_id = cliente.id
      ORDER BY (NULLIF(BTRIM(telefono),'') IS NOT NULL) DESC, es_principal DESC NULLS LAST, created_at,id LIMIT 1;
  ELSIF modalidad <> 'venta-directa' THEN
    RAISE EXCEPTION 'Selecciona un aliado.';
  END IF;
  IF nota IS NULL THEN RAISE EXCEPTION 'Falta el identificador de la operación.'; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(nota::text,0));
  IF EXISTS (SELECT 1 FROM notas_entrega WHERE id = nota) THEN RETURN nota; END IF;
  IF jsonb_typeof(items) IS DISTINCT FROM 'array' OR jsonb_array_length(items) = 0 THEN
    RAISE EXCEPTION 'Agrega al menos un producto.';
  END IF;
  IF modalidad <> 'venta-directa' AND EXISTS (
    SELECT 1 FROM jsonb_array_elements(items) i GROUP BY i->>'producto_id' HAVING count(*) > 1
  ) THEN RAISE EXCEPTION 'Cada producto debe aparecer una sola vez.'; END IF;
  IF modalidad = 'liquidacion' AND EXISTS (
    SELECT 1 FROM stock_aliado s WHERE s.aliado_id = cliente.id AND s.cantidad > 0
    AND NOT EXISTS (SELECT 1 FROM jsonb_array_elements(items) i WHERE (i->>'producto_id')::uuid = s.producto_id)
  ) THEN RAISE EXCEPTION 'Cambió el inventario de la nevera. Actualiza la pantalla y repite el conteo.'; END IF;

  FOR fila IN SELECT value FROM jsonb_array_elements(items) ORDER BY value->>'producto_id'
  LOOP
    SELECT * INTO producto FROM productos WHERE id = (fila->>'producto_id')::uuid;
    cantidad_linea := (fila->>'cantidad')::numeric;
    precio := COALESCE((fila->>'precio_unit')::numeric,
      CASE WHEN cliente.id IS NOT NULL THEN COALESCE(producto.precio_aliado,producto.precio_mayor) END,
      producto.precio_final,producto.precio_detal,0);
    IF modalidad = 'venta-directa' AND venta.id IS NULL AND producto.id IS NULL
        AND NULLIF(BTRIM(fila->>'descripcion'),'') IS NULL THEN
      RAISE EXCEPTION 'Escribe una descripción para cada línea sin producto.';
    END IF;
    previo := NULL;
    conteo := NULL;
    perdida := 0;
    repuesto := 0;
    IF modalidad <> 'venta-directa' THEN
      IF producto.id IS NULL THEN RAISE EXCEPTION 'Selecciona un producto válido.'; END IF;
      SELECT cantidad INTO previo FROM stock_aliado WHERE aliado_id = cliente.id AND producto_id = producto.id FOR UPDATE;
      previo := COALESCE(previo,0);
      IF modalidad = 'liquidacion' THEN
        IF previo IS DISTINCT FROM (fila->>'stock_anterior')::numeric THEN
          RAISE EXCEPTION 'Cambió el inventario de la nevera. Actualiza la pantalla y repite el conteo.';
        END IF;
        conteo := (fila->>'conteo_actual')::numeric;
        perdida := COALESCE((fila->>'merma')::numeric,0);
        repuesto := COALESCE((fila->>'reposicion')::numeric,0);
        cantidad_linea := previo - conteo - perdida;
      ELSE
        repuesto := cantidad_linea;
      END IF;
    END IF;
    IF cantidad_linea IS NULL OR cantidad_linea < 0 OR (cantidad_linea = 0 AND modalidad <> 'liquidacion')
        OR precio < 0 OR COALESCE(conteo,0) < 0 OR perdida < 0 OR repuesto < 0
        OR cantidad_linea > 99999999.99 OR precio > 99999999.99 OR repuesto > 99999999.99
        OR cantidad_linea <> ROUND(cantidad_linea,2) OR precio <> ROUND(precio,2)
        OR conteo <> ROUND(conteo,2) OR perdida <> ROUND(perdida,2) OR repuesto <> ROUND(repuesto,2) THEN
      RAISE EXCEPTION 'Revisa las cantidades, los precios y el conteo de nevera.';
    END IF;
    IF repuesto > 0 THEN
      UPDATE producto_stock SET stock_actual = stock_actual - repuesto
      WHERE producto_id = producto.id AND stock_actual >= repuesto RETURNING stock_actual INTO bodega;
      IF NOT FOUND THEN RAISE EXCEPTION 'Stock insuficiente en bodega para %.', producto.nombre; END IF;
      INSERT INTO movimientos_stock(ambito,operacion,producto_id,aliado_id,cantidad,cantidad_antes,cantidad_despues,motivo)
      VALUES ('producto','traslado',producto.id,cliente.id,-repuesto,bodega+repuesto,bodega,'Reposición de nevera');
    END IF;
    IF modalidad <> 'venta-directa' THEN
      saldo := COALESCE(conteo,previo) + repuesto;
      INSERT INTO stock_aliado(aliado_id,producto_id,cantidad) VALUES(cliente.id,producto.id,saldo)
      ON CONFLICT(aliado_id,producto_id) DO UPDATE SET cantidad = EXCLUDED.cantidad;
    END IF;
    vendidas := vendidas + cantidad_linea;
    lineas := lineas || jsonb_build_array(jsonb_build_object(
      'producto_id', COALESCE(producto.id,(fila->>'producto_id')::uuid),
      'descripcion',COALESCE(NULLIF(BTRIM(fila->>'descripcion'),''),NULLIF(concat_ws(' · ',producto.nombre,producto.presentacion),''),'Producto'),
      'cantidad',cantidad_linea,'precio_unit',precio,'costo_unit',COALESCE(producto.costo,0),
      'stock_anterior',previo,'conteo_actual',conteo,'merma',perdida,'reposicion',repuesto
    ));
  END LOOP;

  IF modalidad = 'liquidacion' AND vendidas > 0 THEN
    INSERT INTO ventas(fecha,aliado_id,estado_pago,notas) VALUES(fecha_operacion,cliente.id,'pendiente',p->>'notas') RETURNING * INTO venta;
    INSERT INTO venta_items(venta_id,producto_id,descripcion,cantidad,precio_unit,costo_unit)
    SELECT venta.id,l.producto_id,l.descripcion,l.cantidad,l.precio_unit,l.costo_unit
    FROM jsonb_to_recordset(lineas) l(producto_id uuid,descripcion text,cantidad numeric,precio_unit numeric,costo_unit numeric)
    WHERE l.cantidad > 0;
    SELECT * INTO venta FROM ventas WHERE id = venta.id;
  END IF;
  SELECT SUM(ROUND((i->>'cantidad')::numeric * (i->>'precio_unit')::numeric,2)) INTO importe FROM jsonb_array_elements(lineas) i;
  INSERT INTO notas_entrega(id,tipo,fecha,aliado_id,venta_id,cliente_nombre,cliente_rif,cliente_direccion,cliente_telefono,cliente_correo,subtotal,total,notas)
  VALUES(nota,modalidad,fecha_operacion,cliente.id,venta.id,
    COALESCE(NULLIF(BTRIM(cliente.razon_social),''),cliente.nombre,NULLIF(BTRIM(p->>'clienteNombre'),''),'Cliente de venta directa'),
    COALESCE(cliente.rif,p->>'clienteRif'),COALESCE(cliente.direccion,p->>'clienteDireccion'),
    COALESCE(contacto.telefono,p->>'clienteTelefono'),COALESCE(contacto.email,p->>'clienteCorreo'),
    importe,importe,COALESCE(p->>'notas',venta.notas));
  INSERT INTO nota_entrega_items(nota_entrega_id,producto_id,descripcion,cantidad,precio_unit,stock_anterior,conteo_actual,merma,reposicion)
  SELECT nota,l.producto_id,l.descripcion,l.cantidad,l.precio_unit,l.stock_anterior,l.conteo_actual,l.merma,l.reposicion
  FROM jsonb_to_recordset(lineas) l(producto_id uuid,descripcion text,cantidad numeric,precio_unit numeric,stock_anterior numeric,conteo_actual numeric,merma numeric,reposicion numeric);
  IF modalidad <> 'venta-directa' THEN
    INSERT INTO movimientos_stock(ambito,operacion,producto_id,aliado_id,cantidad,cantidad_antes,cantidad_despues,motivo,venta_id)
    SELECT 'consignacion', m.operacion,l.producto_id,cliente.id,m.cantidad,m.antes,m.antes+m.cantidad,'Nota de entrega',venta.id
    FROM jsonb_to_recordset(lineas) l(producto_id uuid,cantidad numeric,stock_anterior numeric,conteo_actual numeric,merma numeric,reposicion numeric)
    CROSS JOIN LATERAL (VALUES
      ('venta',CASE WHEN modalidad = 'liquidacion' THEN -l.cantidad ELSE 0 END,l.stock_anterior),
      ('merma',-l.merma,l.stock_anterior-l.cantidad),
      (CASE WHEN modalidad = 'liquidacion' THEN 'restock' ELSE 'traslado' END,l.reposicion,COALESCE(l.conteo_actual,l.stock_anterior))
    ) m(operacion,cantidad,antes) WHERE m.cantidad <> 0;
  END IF;
  IF modalidad = 'liquidacion' AND venta.id IS NOT NULL THEN
    IF venta.monto_total = 0 THEN
      UPDATE ventas SET estado_pago = 'pagada', monto_pagado = 0 WHERE id = venta.id;
    ELSIF p->>'estadoPago' = 'pagada' THEN
      PERFORM fase3_registrar_cobro(venta.id,venta.monto_total,metodo,NULL,fecha_operacion,nota);
    END IF;
  END IF;
  RETURN nota;
END;
$$;

REVOKE EXECUTE ON FUNCTION fase3_operacion(jsonb), fase3_registrar_cobro(uuid,numeric,text,text,date,uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION fase3_operacion(jsonb), fase3_registrar_cobro(uuid,numeric,text,text,date,uuid) TO authenticated;
