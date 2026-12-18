ALTER TABLE ventas
  ADD COLUMN IF NOT EXISTS tasa_iva numeric(5,2) NOT NULL DEFAULT 0 CHECK (tasa_iva IN (0, 16)),
  ADD COLUMN IF NOT EXISTS monto_iva numeric(10,2) NOT NULL DEFAULT 0;

ALTER TABLE ventas DROP COLUMN IF EXISTS ganancia;
ALTER TABLE ventas ADD COLUMN ganancia numeric(10,2) GENERATED ALWAYS AS (
  COALESCE(monto_total, 0) - monto_iva - COALESCE(costo_total, 0)
) STORED;

ALTER TABLE notas_entrega ADD COLUMN IF NOT EXISTS monto_iva numeric(10,2) NOT NULL DEFAULT 0;

CREATE OR REPLACE FUNCTION recalc_venta_totales(v_id uuid)
RETURNS void LANGUAGE sql SET search_path = public AS $$
  UPDATE ventas v SET
    monto_total = totales.base + ROUND(totales.base * v.tasa_iva / 100, 2),
    monto_iva = ROUND(totales.base * v.tasa_iva / 100, 2),
    costo_total = totales.costo
  FROM (
    SELECT COALESCE(SUM(subtotal),0) AS base, COALESCE(SUM(subtotal_costo),0) AS costo
    FROM venta_items WHERE venta_id = v_id
  ) totales
  WHERE v.id = v_id;
$$;

ALTER TABLE caja_movimientos DROP CONSTRAINT IF EXISTS caja_movimientos_origen_check;
ALTER TABLE caja_movimientos ADD CONSTRAINT caja_movimientos_origen_check
  CHECK (origen IN ('manual', 'venta-auto', 'iva-auto'));

CREATE OR REPLACE FUNCTION sync_caja_venta()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE
  ingreso numeric := COALESCE(NEW.monto_total,0);
  reserva numeric := COALESCE(NEW.costo_total,0);
  iva numeric := NEW.monto_iva;
BEGIN
  DELETE FROM caja_movimientos WHERE venta_id = NEW.id AND origen IN ('venta-auto','iva-auto');
  IF NEW.estado_pago = 'pendiente' THEN RETURN NEW; END IF;
  IF NEW.estado_pago = 'parcial' THEN
    ingreso := COALESCE(NEW.monto_pagado,0);
    IF ingreso <= 0 THEN RETURN NEW; END IF;
    reserva := ROUND(reserva * ingreso / NULLIF(NEW.monto_total,0),2);
    iva := ROUND(iva * ingreso / NULLIF(NEW.monto_total,0),2);
  END IF;
  IF ingreso > 0 THEN
    INSERT INTO caja_movimientos (fecha,tipo,categoria,monto,metodo_pago,descripcion,venta_id,origen)
    VALUES (NEW.fecha,'ingreso','venta',ingreso,NEW.metodo_pago,'Venta #' || left(NEW.id::text,8),NEW.id,'venta-auto');
  END IF;
  IF reserva > 0 THEN
    INSERT INTO caja_movimientos (fecha,tipo,categoria,monto,descripcion,venta_id,origen)
    VALUES (NEW.fecha,'egreso','materia-prima',reserva,'Fondo restock auto (venta #' || left(NEW.id::text,8) || ')',NEW.id,'venta-auto');
  END IF;
  IF iva > 0 THEN
    INSERT INTO caja_movimientos (fecha,tipo,categoria,monto,descripcion,venta_id,origen)
    VALUES (NEW.fecha,'egreso','iva-reservado',iva,'IVA reservado (venta #' || left(NEW.id::text,8) || ')',NEW.id,'iva-auto');
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION copiar_iva_en_nota()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.venta_id IS NOT NULL THEN
    SELECT monto_iva INTO NEW.monto_iva FROM ventas WHERE id = NEW.venta_id;
    NEW.total := NEW.subtotal + NEW.monto_iva;
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS notas_entrega_iva ON notas_entrega;
CREATE TRIGGER notas_entrega_iva BEFORE INSERT ON notas_entrega
FOR EACH ROW EXECUTE FUNCTION copiar_iva_en_nota();

CREATE OR REPLACE FUNCTION crear_venta_con_iva(
  p_fecha date, p_aliado uuid, p_metodo text, p_notas text, p_aplica_iva boolean, p_items jsonb
) RETURNS uuid LANGUAGE plpgsql SET search_path = public AS $$
DECLARE
  venta uuid;
BEGIN
  IF jsonb_typeof(p_items) IS DISTINCT FROM 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Agrega al menos un producto a la venta.';
  END IF;
  INSERT INTO ventas(fecha,aliado_id,metodo_pago,notas,tasa_iva)
  VALUES (p_fecha,p_aliado,p_metodo,p_notas,CASE WHEN p_aplica_iva THEN 16 ELSE 0 END)
  RETURNING id INTO venta;
  INSERT INTO venta_items(venta_id,producto_id,descripcion,cantidad,precio_unit,costo_unit)
  SELECT venta,i.producto_id,i.descripcion,i.cantidad,i.precio_unit,i.costo_unit
  FROM jsonb_to_recordset(p_items) i(producto_id uuid,descripcion text,cantidad numeric,precio_unit numeric,costo_unit numeric);
  RETURN venta;
END;
$$;
REVOKE EXECUTE ON FUNCTION crear_venta_con_iva(date,uuid,text,text,boolean,jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION crear_venta_con_iva(date,uuid,text,text,boolean,jsonb) TO authenticated;
