-- Taklifnomachi: wedding and love collections. Existing template settings are preserved.
INSERT INTO public.templates (id, category, name_uz, name_ru, tag_uz, tag_ru, is_free, price, bg_style, accent_color, text_color, decoration, sample_data, sort_order) VALUES
  ('w6', 'wedding', 'Samarqand darvozasi', 'Ворота Самарканда', 'To‘y', 'Свадьба', true, 0, '#17376b', '#efd18e', '#fff4da', 'gate', '{"name1":"Aziz","name2":"Madina"}', 20),
  ('w7', 'wedding', 'Zar tikilgan atlas', 'Золотой атлас', 'To‘y', 'Свадьба', true, 0, '#641f3b', '#f6cb80', '#fff2dd', 'atlas', '{"name1":"Aziz","name2":"Madina"}', 21),
  ('w8', 'wedding', 'Bodom gullagan bog‘', 'Цветущий миндаль', 'To‘y', 'Свадьба', true, 0, '#eee4d8', '#42634e', '#2f4537', 'garden', '{"name1":"Aziz","name2":"Madina"}', 22),
  ('w9', 'wedding', 'Ikki uzuk, bir sana', 'Два кольца, одна дата', 'To‘y', 'Свадьба', true, 0, '#faf4e6', '#82552c', '#402f25', 'rings', '{"name1":"Aziz","name2":"Madina"}', 23),
  ('w10', 'wedding', 'Qora baxmal', 'Чёрный бархат', 'To‘y', 'Свадьба', true, 0, '#211b20', '#e8ae84', '#fff0dc', 'velvet', '{"name1":"Aziz","name2":"Madina"}', 24),
  ('w11', 'wedding', 'Bog‘dagi piknik', 'Пикник в саду', 'To‘y', 'Свадьба', true, 0, '#fff0cf', '#625422', '#4c4625', 'picnic', '{"name1":"Aziz","name2":"Madina"}', 25),
  ('w12', 'wedding', 'Tog‘lar orasida', 'Среди гор', 'To‘y', 'Свадьба', true, 0, '#233b33', '#ffdb9f', '#fff5d9', 'mountain', '{"name1":"Aziz","name2":"Madina"}', 26),
  ('w13', 'wedding', 'To‘y gazetasi', 'Свадебная газета', 'To‘y', 'Свадьба', true, 0, '#f8edd9', '#63332e', '#322620', 'paper', '{"name1":"Aziz","name2":"Madina"}', 27),
  ('w14', 'wedding', 'Ikki kishilik chipta', 'Билет на двоих', 'To‘y', 'Свадьба', true, 0, '#dcdce9', '#554685', '#292747', 'ticket', '{"name1":"Aziz","name2":"Madina"}', 28),
  ('w15', 'wedding', 'Mum muhrli maktub', 'Письмо с печатью', 'To‘y', 'Свадьба', true, 0, '#f3e1d7', '#7c314a', '#562934', 'seal', '{"name1":"Aziz","name2":"Madina"}', 29),
  ('l4', 'love', 'Birinchi uchrashuv', 'Первая встреча', 'Dil izhori', 'Признание', true, 0, '#eee6d9', '#704336', '#473227', 'polaroid', '{"from":"Aziz","to":"Madina"}', 30),
  ('l5', 'love', 'Sen bilan 365 kun', '365 дней с тобой', 'Dil izhori', 'Признание', true, 0, '#e8dfce', '#695437', '#41382b', 'seasons', '{"from":"Aziz","to":"Madina"}', 31),
  ('l6', 'love', 'Oramizdagi masofa', 'Расстояние между нами', 'Dil izhori', 'Признание', true, 0, '#e6ece0', '#345e54', '#293d38', 'distance', '{"from":"Aziz","to":"Madina"}', 32),
  ('l7', 'love', 'Seni sevishimning 10 sababi', '10 причин, почему я люблю тебя', 'Dil izhori', 'Признание', true, 0, '#efdce3', '#7a345b', '#4f253b', 'reasons', '{"from":"Aziz","to":"Madina"}', 33),
  ('l8', 'love', 'Yarashamizmi?', 'Помиримся?', 'Dil izhori', 'Признание', true, 0, '#f7ebd9', '#7a4a3e', '#493631', 'apology', '{"from":"Aziz","to":"Madina"}', 34),
  ('l9', 'love', 'Birga ketamizmi?', 'Пойдём вместе?', 'Dil izhori', 'Признание', true, 0, '#f5e7bb', '#625022', '#463c24', 'date', '{"from":"Aziz","to":"Madina"}', 35),
  ('l10', 'love', 'Bizning filmimiz', 'Наш фильм', 'Dil izhori', 'Признание', true, 0, '#251d24', '#efbba0', '#f9e6d3', 'film', '{"from":"Aziz","to":"Madina"}', 36),
  ('l11', 'love', 'Yulduzlar orasida', 'Среди звёзд', 'Dil izhori', 'Признание', true, 0, '#182039', '#f0c982', '#f9e6c2', 'stars', '{"from":"Aziz","to":"Madina"}', 37),
  ('l12', 'love', 'Kelajakdagi bizga', 'Нам из будущего', 'Dil izhori', 'Признание', true, 0, '#e5e4d7', '#436755', '#303f34', 'future', '{"from":"Aziz","to":"Madina"}', 38),
  ('l13', 'love', 'Bitta savol', 'Один вопрос', 'Dil izhori', 'Признание', true, 0, '#331c29', '#f0c88e', '#fff1db', 'proposal', '{"from":"Aziz","to":"Madina"}', 39)
ON CONFLICT (id) DO NOTHING;
