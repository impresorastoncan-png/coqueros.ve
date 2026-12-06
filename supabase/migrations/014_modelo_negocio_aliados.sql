ALTER TABLE aliados
  ADD COLUMN IF NOT EXISTS modelo_negocio text
    CHECK (modelo_negocio IN ('consignacion', 'pago'));
