-- Seed menu items. Prices are VAT-inclusive gross in integer cents; vat_rate_bp = 810 (8.1%).
-- One item per category is marked unavailable to exercise the available-only filter.

INSERT INTO dish (name, description, category, price_cents, vat_rate_bp, available) VALUES
    -- STARTER
    ('Bruschetta al Pomodoro', 'Grilled bread, San Marzano tomatoes, basil, garlic', 'STARTER', 1400, 810, TRUE),
    ('Vitello Tonnato',        'Thin-sliced veal, tuna-caper sauce',                  'STARTER', 1900, 810, TRUE),
    ('Burrata Pugliese',       'Creamy burrata, datterini tomatoes, olive oil',       'STARTER', 1800, 810, TRUE),
    ('Carpaccio di Manzo',     'Beef carpaccio, rocket, parmesan (seasonal)',         'STARTER', 2100, 810, FALSE),

    -- MAIN
    ('Spaghetti alle Vongole', 'Spaghetti, clams, white wine, parsley',               'MAIN',    2600, 810, TRUE),
    ('Risotto ai Funghi',      'Carnaroli risotto, porcini mushrooms, parmesan',      'MAIN',    2400, 810, TRUE),
    ('Pizza Margherita',       'Tomato, mozzarella di bufala, basil',                 'MAIN',    1900, 810, TRUE),
    ('Ossobuco alla Milanese', 'Braised veal shank, gremolata, saffron risotto',      'MAIN',    3400, 810, TRUE),
    ('Branzino al Forno',      'Whole baked sea bass, herbs (market availability)',   'MAIN',    3600, 810, FALSE),

    -- DESSERT
    ('Tiramisù',               'Mascarpone, espresso-soaked savoiardi, cocoa',        'DESSERT', 1100, 810, TRUE),
    ('Panna Cotta',            'Vanilla panna cotta, berry coulis',                   'DESSERT', 1000, 810, TRUE),
    ('Cannoli Siciliani',      'Crisp shells, sweet ricotta, candied orange',         'DESSERT', 1200, 810, FALSE),

    -- DRINK
    ('Acqua Panna 0.75l',      'Still mineral water',                                 'DRINK',    750, 810, TRUE),
    ('San Pellegrino 0.75l',   'Sparkling mineral water',                             'DRINK',    750, 810, TRUE),
    ('Espresso',               'Single shot',                                         'DRINK',    450, 810, TRUE),
    ('Chianti Classico 0.2l',  'Glass of Tuscan red',                                 'DRINK',    900, 810, TRUE),
    ('Aperol Spritz',          'Aperol, prosecco, soda',                              'DRINK',   1300, 810, FALSE),

    -- KIDS
    ('Pasta al Pomodoro',      'Small pasta with tomato sauce',                       'KIDS',     900, 810, TRUE),
    ('Mini Pizza Margherita',  'Kid-sized margherita',                                'KIDS',    1000, 810, TRUE),
    ('Gelato (2 scoops)',      'Two scoops, choice of flavours',                      'KIDS',     600, 810, FALSE);
