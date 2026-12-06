ALTER TABLE objetivos DROP CONSTRAINT IF EXISTS objetivos_metrica_check;
ALTER TABLE objetivos ADD CONSTRAINT objetivos_metrica_check CHECK (metrica IN (
  'ganancia_mensual', 'ganancia_semanal', 'ganancia_acumulada', 'saldo_caja',
  'ventas_mensual', 'ventas_semanal', 'aliados_activos', 'neveras_colocadas',
  'unidades_vendidas_mes', 'custom'
));

UPDATE objetivos
SET titulo = '30 alianzas comerciales activas', target_valor = 30,
    estado = CASE WHEN estado = 'cumplido' THEN 'activo' ELSE estado END
WHERE metrica = 'aliados_activos' AND target_valor = 10
  AND estado <> 'cancelado'
  AND titulo ~* '\m10\M';

UPDATE objetivos
SET metrica = 'saldo_caja', valor_inicial = 0,
    descripcion = 'Ahorros disponibles según el saldo histórico de Caja: ingresos menos egresos.'
WHERE metrica IN ('ganancia_acumulada', 'custom')
  AND estado IN ('activo', 'pausado')
  AND titulo ~* 'comprar.*never';
