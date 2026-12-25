-- Enable four gallery templates without overriding existing admin edits.
INSERT INTO public.templates
  (id, category, name_uz, name_ru, tag_uz, tag_ru, is_free, price,
   bg_style, accent_color, text_color, decoration, sample_data, sort_order)
VALUES
  ('w4','wedding','Gulzor','Цветущий сад','To‘y','Свадьба',true,0,
   '#f4dfdf','#a05565','#733943','flowers','{"name1":"Yusuf","name2":"Zebo"}',10),
  ('w5','wedding','Parijdagi tun','Парижская ночь','To‘y','Свадьба',true,0,
   '#392d39','#dbaa94','#ffebdb','rings','{"name1":"Dilshod","name2":"Nigora"}',11),
  ('e3','event','Ochiq osmon','Под открытым небом','Tadbir','Мероприятие',true,0,
   '#e5ead5','#365742','#2d4733','leaves','{"name":"Bahor uchrashuvi"}',12),
  ('l3','love','Oy shu’lasi','Лунный свет','Dil izhori','Признание',true,0,
   '#1c253b','#e1c28a','#f6ddac','moon','{"from":"Aziz","to":"Madina"}',13)
ON CONFLICT (id) DO NOTHING;
