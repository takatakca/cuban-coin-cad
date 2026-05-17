
CREATE OR REPLACE FUNCTION public.create_pending_order_for_solana_pay(
  p_product_id uuid,
  p_quantity integer
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_product products;
  v_merchant merchants;
  v_total numeric;
  v_order_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  IF p_quantity IS NULL OR p_quantity < 1 THEN RAISE EXCEPTION 'Invalid quantity'; END IF;

  SELECT * INTO v_product FROM products WHERE id = p_product_id AND active = true;
  IF NOT FOUND THEN RAISE EXCEPTION 'Product not available'; END IF;

  SELECT * INTO v_merchant FROM merchants WHERE id = v_product.merchant_id;
  IF NOT FOUND OR v_merchant.status <> 'approved' THEN RAISE EXCEPTION 'Merchant not approved'; END IF;

  v_total := v_product.price_cct * p_quantity;

  INSERT INTO orders(customer_user_id, merchant_id, total_cct, status)
  VALUES (auth.uid(), v_merchant.id, v_total, 'pending')
  RETURNING id INTO v_order_id;

  INSERT INTO order_items(order_id, product_id, quantity, unit_price_cct)
  VALUES (v_order_id, v_product.id, p_quantity, v_product.price_cct);

  RETURN v_order_id;
END $$;
