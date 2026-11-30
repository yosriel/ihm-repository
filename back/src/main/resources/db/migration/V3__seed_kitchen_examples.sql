INSERT INTO products
    (id, slug, brand, name, description, price, previous_price, rating, review_count,
     capacity, color, image, seller, seller_type, delivery, stock, max_quantity)
VALUES
    ('cafetera-goteo', 'cafetera-goteo', 'Casa Demo', 'Cafetera de goteo 1.25 L',
     'Prepara café filtrado con una jarra de vidrio y un depósito con indicador de nivel.',
     119.90, 149.90, 4.6, 42, '1.25 L', 'negro', '/images/cafetera-goteo.webp', 'Falabella', 'falabella', 'both', 14, 3),
    ('licuadora-vaso', 'licuadora-vaso', 'Casa Demo', 'Licuadora con vaso de vidrio 1.5 L',
     'Tritura y mezcla con un vaso de vidrio graduado y un control giratorio de velocidades.',
     169.90, 219.90, 4.7, 65, '1.5 L', 'acero', '/images/licuadora-vaso.webp', 'Falabella', 'falabella', 'both', 10, 2),
    ('hervidor-electrico', 'hervidor-electrico', 'Casa Demo', 'Hervidor eléctrico 1.7 L',
     'Calienta agua con una jarra de acero inoxidable y apagado automático.',
     89.90, 109.90, 4.5, 35, '1.7 L', 'acero', '/images/hervidor-electrico.webp', 'Casa Demo', 'marketplace', 'home', 16, 3);

INSERT INTO product_features (product_id, feature_order, feature) VALUES
    ('cafetera-goteo', 0, 'Jarra de vidrio de 1.25 litros'),
    ('cafetera-goteo', 1, 'Indicador de nivel de agua'),
    ('cafetera-goteo', 2, 'Filtro reutilizable'),
    ('licuadora-vaso', 0, 'Vaso graduado de vidrio de 1.5 litros'),
    ('licuadora-vaso', 1, 'Control giratorio de velocidades'),
    ('licuadora-vaso', 2, 'Tapa desmontable'),
    ('hervidor-electrico', 0, 'Capacidad de 1.7 litros'),
    ('hervidor-electrico', 1, 'Cuerpo de acero inoxidable'),
    ('hervidor-electrico', 2, 'Apagado automático');
