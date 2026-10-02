-- The real G-TEC ASOs (districts) and centres with their official codes. Official codes like KL1-4, GCE-2 and LD-2
-- have a 1-digit number, so the centre code check now allows 1-4 digits. ASOs carry no code in the official list;
-- the short code below is what an ASO types at login. app.load_gtec_centres(org) upserts the list by code (names
-- and ASO follow the list; nothing is deactivated) and is run for every org that already exists.
alter table public.centres drop constraint centres_code_check;
alter table public.centres add constraint centres_code_check check (code = upper(code) and code ~ '^[A-Z0-9]{2,8}-[0-9]{1,4}$');

create function app.load_gtec_centres(p_org uuid) returns void language sql set search_path = public, pg_temp as $$
  insert into public.districts (org_id, code, name) select p_org, v.code, v.name from (values
      ('TVM', 'TRIVANDRUM'), ('KLM', 'KOLLAM'), ('PTA', 'PATHANAMTHITTA'), ('IDK', 'IDUKKI'), ('KTM', 'KOTTAYAM'),
      ('ALP', 'ALAPPUZHA'), ('EKM', 'ERNAKULAM'), ('TSR', 'THRISSUR'), ('PKD', 'PALAKKAD'), ('MLP', 'MALAPPURAM'),
      ('CLT', 'CALICUT'), ('WYD', 'WAYANAD'), ('KNR', 'KANNUR'), ('LKD', 'LAKSHADWEEP')
  ) v (code, name)
  on conflict (code) do update set name = excluded.name, updated_at = now();

  insert into public.centres (org_id, district_id, code, name)
  select p_org, d.id, v.code, v.name from (values
      ('KL1-4', 'PALAYAM', 'TVM'), ('KL1-1', 'MALAYINKEEZHU', 'TVM'), ('KL1-5', 'MANACAUD', 'TVM'), ('KL1-10', 'ATTINGAL', 'TVM'),
      ('KL1-8', 'NEYYATTINKARA', 'TVM'), ('KL1-11', 'VARKALA', 'TVM'), ('KL1-12', 'POTHENCODE', 'TVM'), ('KL1-13', 'SREEKARIYAM', 'TVM'),
      ('KL1-14', 'KILIMANOOR', 'TVM'), ('KL1-3', 'NALANCHIRA', 'TVM'), ('KL1-18', 'PARASSALA', 'TVM'), ('KL1-19', 'KATTAKADA', 'TVM'),
      ('KL1-9', 'POOVAR', 'TVM'), ('KL1-20', 'VELLANADU', 'TVM'), ('KL1-16', 'VENJARAMOODU', 'TVM'), ('KL1-15', 'NEDUMANGAD', 'TVM'),
      ('KL1-21', 'KAZHAKUTTOM', 'TVM'), ('KL1-22', 'PRAVACHAMBALAM', 'TVM'), ('KL1-23', 'PALODE', 'TVM'), ('KL1-24', 'KALLAMBALAM', 'TVM'),
      ('KL1-25', 'THIRUMALA', 'TVM'), ('KL2-1', 'CHINNAKKADA', 'KLM'), ('KL2-2', 'S N COLLEGE JN.', 'KLM'), ('KL2-5', 'ANCHAL', 'KLM'),
      ('KL2-7', 'KOTTIYAM', 'KLM'), ('KL2-6', 'VELLAYITTAMBALAM', 'KLM'), ('KL2-8', 'SASTHAMKOTTA', 'KLM'), ('KL2-9', 'KUNDARA', 'KLM'),
      ('KL2-12', 'KOTTARAKKARA', 'KLM'), ('KL2-11', 'PARIPPALLY', 'KLM'), ('KL2-16', 'PATHANAPURAM', 'KLM'), ('KL2-18', 'KARICODE', 'KLM'),
      ('KL2-19', 'NILAMEL', 'KLM'), ('KL2-21', 'KARUNAGAPPALLY', 'KLM'), ('KL2-22', 'CHAVARA', 'KLM'), ('KL2-23', 'PUNALUR', 'KLM'),
      ('KL2-24', 'AYOOR', 'KLM'), ('KL2-25', 'KANNANALLOOR', 'KLM'), ('KL2-26', 'PUTHOOR', 'KLM'), ('KL3-4', 'RANNI', 'PTA'),
      ('KL3-1', 'THIRUVALLA', 'PTA'), ('KL3-3', 'ADOOR', 'PTA'), ('KL3-5', 'MALLAPPALLY', 'PTA'), ('KL3-6', 'PANDALAM', 'PTA'),
      ('KL3-8', 'KOZHENCHERRY', 'PTA'), ('KL3-2', 'PATHANAMTHITTA', 'PTA'), ('KL3-7', 'KONNI', 'PTA'), ('KL3-11', 'CHITTAR', 'PTA'),
      ('KL3-12', 'KADAMPANAD', 'PTA'), ('KL3-13', 'VADASSERIKKARA', 'PTA'), ('KL4-4', 'ADIMALY - ASO', 'IDK'), ('KL4-2', 'RAJAKUMARI', 'IDK'),
      ('KL4-3', 'KATTAPPANA', 'IDK'), ('KL4-6', 'KUMILY', 'IDK'), ('KL4-10', 'NEDUMKANDAM', 'IDK'), ('KL4-12', 'CHERUTHONI', 'IDK'),
      ('KL4-11', 'THODUPUZHA', 'IDK'), ('KL4-13', 'MURICKASSERY', 'IDK'), ('KL5-5', 'AYARKUNNAM', 'KTM'), ('KL5-13', 'BAKER JN', 'KTM'),
      ('KL5-3', 'CHANGANASSERY', 'KTM'), ('KL5-8', 'ERATTUPETTA', 'KTM'), ('KL5-17', 'ERUMELY', 'KTM'), ('KL5-14', 'KADUTHURUTHY', 'KTM'),
      ('KL5-2', 'KANJIRAPALLY', 'KTM'), ('KL5-19', 'KARUKACHAL', 'KTM'), ('KL5-16', 'KURAVILANGAD', 'KTM'), ('KL5-18', 'MUNDAKAYAM', 'KTM'),
      ('KL5-6', 'PALA', 'KTM'), ('KL5-10', 'PAMPADY', 'KTM'), ('KL5-7', 'VAIKOM', 'KTM'), ('KL6-4', 'CHERTHALA-ASO', 'ALP'),
      ('KL6-2', 'MAVELIKARA', 'ALP'), ('KL6-5', 'CHENGANNUR', 'ALP'), ('KL6-6', 'MANNAR', 'ALP'), ('KL6-3', 'HARIPAD', 'ALP'),
      ('KL6-7', 'KAYAMKULAM', 'ALP'), ('KL6-11', 'ALAPPUZHA CITY', 'ALP'), ('KL6-10', 'EDATHUA', 'ALP'), ('KL6-12', 'CHARUMMOOD', 'ALP'),
      ('KL6-13', 'ERAMALLOOR', 'ALP'), ('KL6-14', 'AMBALAPUZHA', 'ALP'), ('KL6-15', 'MANNANCHERRY', 'ALP'), ('KL6-16', 'NEDUMUDY', 'ALP'),
      ('KL6-17', 'MULLAKKAL', 'ALP'), ('KL7-3', 'ALUVA', 'EKM'), ('KL7-7', 'ANGAMALY', 'EKM'), ('KL7-20', 'ERNAKULAM SOUTH', 'EKM'),
      ('KL7-14', 'FORT KOCHI', 'EKM'), ('KL7-10', 'KACHERIPADY', 'EKM'), ('KL7-19', 'KALAMASSERY', 'EKM'), ('KL7-21', 'KOLENCHERY', 'EKM'),
      ('KL7-1', 'KOOTHATTUKULAM', 'EKM'), ('KL7-8', 'KOTHAMANGALAM', 'EKM'), ('KL7-12', 'MUVATTUPUZHA', 'EKM'), ('KL7-15', 'NARAKKAL', 'EKM'),
      ('KL7-11', 'NORTH PARAVOOR', 'EKM'), ('KL7-5', 'PALARIVATTOM', 'EKM'), ('KL7-17', 'PALLURUTHY', 'EKM'), ('KL7-9', 'PERUMBAVOOR', 'EKM'),
      ('KL7-22', 'PIRAVOM', 'EKM'), ('KL7-18', 'THRIPUNITHURA', 'EKM'), ('KL8-16', 'THRISSUR ROUND (A S O)', 'TSR'), ('KL8-5', 'CHAVAKKAD', 'TSR'),
      ('KL8-8', 'KUNNAMKULAM', 'TSR'), ('KL8-7', 'KODUNGALLUR', 'TSR'), ('KL8-4', 'NATTIKA', 'TSR'), ('KL8-6', 'CHELAKKARA', 'TSR'),
      ('KL8-17', 'CHALAKUDY', 'TSR'), ('KL8-12', 'WADAKKANCHERY', 'TSR'), ('KL8-14', 'MUNDUR', 'TSR'), ('KL8-15', 'IRINJALAKUDA', 'TSR'),
      ('KL8-18', 'AMBALLUR', 'TSR'), ('KL8-19', 'VADANAPPALLY', 'TSR'), ('KL8-20', 'GURUVAYOOR', 'TSR'), ('KL8-21', 'VADAKKEKKAD', 'TSR'),
      ('KL8-26', 'KODAKARA', 'TSR'), ('KL8-28', 'PAVARATTY', 'TSR'), ('KL8-23', 'THIRUVILWAMALA', 'TSR'), ('KL8-27', 'MALA', 'TSR'),
      ('KL8-30', 'THRISSUR SAKTHAN', 'TSR'), ('KL8-24', 'PERINJANAM', 'TSR'), ('KL8-31', 'KECHERY', 'TSR'), ('KL8-32', 'ERUMAPETTY', 'TSR'),
      ('KL8-33', 'ALTHARA', 'TSR'), ('KL9-4', 'PALAKKAD (ASO)', 'PKD'), ('KL9-2', 'OLAVAKKODE', 'PKD'), ('KL9-3', 'CHERPLACHERY', 'PKD'),
      ('KL9-6', 'CHITTUR', 'PKD'), ('KL9-7', 'PATTAMBI', 'PKD'), ('KL9-19', 'MANNARKKAD', 'PKD'), ('KL9-15', 'SHORNUR', 'PKD'),
      ('KL9-10', 'VADAKKANCHERY', 'PKD'), ('KL9-11', 'AGALY', 'PKD'), ('KL9-14', 'PADINJARANGADI', 'PKD'), ('KL9-16', 'KANJIKODE', 'PKD'),
      ('KL9-17', 'KOOTTANAD', 'PKD'), ('KL9-8', 'NENMARA', 'PKD'), ('KL9-22', 'SREEKRISHNAPURAM', 'PKD'), ('KL9-23', 'KODUVAYUR', 'PKD'),
      ('KL9-25', 'KOLLENGODE', 'PKD'), ('KL9-5', 'OTTAPPALAM', 'PKD'), ('KL9-26', 'KOPPAM', 'PKD'), ('KL9-18', 'ALATHUR', 'PKD'),
      ('KL9-20', 'KONGAD', 'PKD'), ('KL9-31', 'MEENAKSHIPURAM', 'PKD'), ('KL9-32', 'KOZHINJAMPARA', 'PKD'), ('KL10-1', 'TIRUR', 'MLP'),
      ('KL10-4', 'KOTTAKKAL', 'MLP'), ('KL10-5', 'AREACODE', 'MLP'), ('KL10-7', 'CHEMMAD', 'MLP'), ('KL10-8', 'TANUR', 'MLP'),
      ('KL10-9', 'VALANCHERY', 'MLP'), ('KL10-10', 'PERINTHALMANNA', 'MLP'), ('KL10-11', 'WANDOOR', 'MLP'), ('KL10-12', 'KONDOTTY', 'MLP'),
      ('KL10-13', 'PONNANI', 'MLP'), ('KL10-16', 'PULAMANTHOLE', 'MLP'), ('KL10-18', 'PARAPPANAGADI', 'MLP'), ('KL10-21', 'PUTHANATHANI', 'MLP'),
      ('KL10-22', 'MALAPPURAM', 'MLP'), ('KL10-23', 'MANJERI', 'MLP'), ('KL10-28', 'EDAPPAL', 'MLP'), ('KL10-29', 'NILAMBUR', 'MLP'),
      ('KL10-32', 'KARUVARAKUNDU', 'MLP'), ('KL10-34', 'PANDIKKAD', 'MLP'), ('KL10-37', 'TANALUR', 'MLP'), ('KL10-38', 'CHELARI', 'MLP'),
      ('KL10-6', 'MELATTUR', 'MLP'), ('KL10-24', 'VENGARA', 'MLP'), ('KL10-40', 'EDAKKARA', 'MLP'), ('KL10-41', 'ALANALLUR', 'MLP'),
      ('KL10-42', 'KARINKALLATHANI', 'MLP'), ('KL10-43', 'CHANGARAMKULAM', 'MLP'), ('KL10-44', 'ALATHIYOOR', 'MLP'), ('KL10-15', 'KUTTIPPURAM', 'MLP'),
      ('KL10-45', 'KUNNUMPURAM', 'MLP'), ('KL10-17', 'EDAVANNAPPARA', 'MLP'), ('KL10-33', 'VAILATHUR', 'MLP'), ('GCE-2', 'GCE PERINTHALMANNA', 'MLP'),
      ('KL11-1', 'CALICUT MAIN CENTRE', 'CLT'), ('KL11-19', 'BALUSSERY', 'CLT'), ('KL11-18', 'KAKKODI', 'CLT'), ('KL11-11', 'KOYILANDI', 'CLT'),
      ('KL11-16', 'KUNNAMANGALAM', 'CLT'), ('KL11-9', 'MEDICAL COLLEGE', 'CLT'), ('KL11-14', 'KUTTIYADI', 'CLT'), ('KL11-4', 'NARIKKUNI', 'CLT'),
      ('KL11-10', 'RAMANATTUKARA', 'CLT'), ('KL11-6', 'THAMARASSERY', 'CLT'), ('KL11-15', 'FEROKE', 'CLT'), ('KL11-22', 'KODUVALLY', 'CLT'),
      ('KL11-24', 'MAVOOR', 'CLT'), ('KL11-29', 'TOWN CENTRE', 'CLT'), ('KL11-3', 'PANTHEERANKAVU', 'CLT'), ('KL11-34', 'PERAMBRA', 'CLT'),
      ('KL11-7', 'MUKKAM', 'CLT'), ('KL11-35', 'VATAKARA', 'CLT'), ('KL11-39', 'THIRUVAMBADI', 'CLT'), ('KL11-38', 'KAITHAPOYIL', 'CLT'),
      ('KL11-40', 'NADUVANNUR', 'CLT'), ('KL11-41', 'KAKKATTIL', 'CLT'), ('KL11-42', 'POONOOR', 'CLT'), ('KL11-43', 'NADAPURAM', 'CLT'),
      ('KL11-32', 'CALICUT CITY CENTRE', 'CLT'), ('KL11-5', 'PAYYOLI', 'CLT'), ('KL12-4', 'SULTHAN BATHERI', 'WYD'), ('KL12-7', 'KALPETTA', 'WYD'),
      ('KL12-2', 'PULPALLY', 'WYD'), ('KL12-3', 'MEPPADI', 'WYD'), ('KL12-5', 'MANANTHAVADI', 'WYD'), ('KL12-6', 'MEENANGADI', 'WYD'),
      ('KL12-8', 'PANAMARAM', 'WYD'), ('KL12-9', 'PADINHARATHARA', 'WYD'), ('KL12-10', 'GUDALUR', 'WYD'), ('KL13-1', 'KANNUR', 'KNR'),
      ('KL13-5', 'THALASSERY', 'KNR'), ('KL13-2', 'IRITTY', 'KNR'), ('KL13-3', 'PAYYANNUR', 'KNR'), ('KL13-6', 'THALIPARAMBA', 'KNR'),
      ('KL13-7', 'PANOOR', 'KNR'), ('KL13-8', 'SREEKANDAPURAM', 'KNR'), ('KL13-9', 'CHERUPUZHA', 'KNR'), ('KL13-10', 'MATTANNUR', 'KNR'),
      ('KL13-12', 'ALAKODE', 'KNR'), ('KL13-13', 'KUTHUPARAMBA', 'KNR'), ('KL13-14', 'MAHE', 'KNR'), ('KL13-16', 'PERAVOOR', 'KNR'),
      ('KL14-4', 'NILESHWAR', 'KNR'), ('KL14-1', 'KASARAGOD', 'KNR'), ('KL14-3', 'KANHANGAD', 'KNR'), ('KL14-6', 'BADIADKA', 'KNR'),
      ('KL14-7', 'UPPALA', 'KNR'), ('KL14-8', 'VELLARIKUNDU', 'KNR'), ('LD-2', 'KAVARATTI', 'LKD')
  ) v (code, name, aso) join public.districts d on d.code = v.aso
  on conflict (code) do update set name = excluded.name, district_id = excluded.district_id, updated_at = now();
$$;
revoke all on function app.load_gtec_centres(uuid) from public;

select app.load_gtec_centres(id) from public.orgs;
