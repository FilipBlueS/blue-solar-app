insert into salony(nazwa,dawna_nazwa,plik,arkusz,tytul,kabiny,cena_min) values
('Bełchatów (VIVA)','Solarium VIVA','Solarium_VIVA_Bełchatów','m-czne Viva Bełchatów','Solarium VIVA - Bełchatów ViVA',5,3.0),
('Bielsko-Biała',null,'Bielsko-Biała','m-czne Bielsko','Blue Solar Studio - Bielsko-Biała',4,3.4),
('Bytom','dawny Stroszek','STROSZEK','m-czne Stroszek','Blue Solar Studio - Stroszek',8,3.0),
('Chorzów','dawna Oaza','OAZA','miesięczne OAZA','Blue Solar Studio - Oaza Chorzów',6,3.0),
('Gliwice Dworcowa','dawny Ikar','Ikar','IKAR miesięczne','Blue Solar Studio - Nowy IKAR',6,3.0),
('Gliwice Sośnica',null,'Sośnica','miesięczne SOŚNICA','Blue Solar Studio - Sośnica',6,2.8),
('Knurów',null,'KNURÓW','m-czne KNURÓW','Blue Solar Studio - Knurów',4,2.8),
('Łaziska',null,'ŁAZISKA','miesięczne Łaziska','Blue Solar Studio - Łaziska',5,3.0),
('Mysłowice',null,'Mysłowice','m-czne Mysłowice','Blue Solar Studio - Mysłowice',6,3.0),
('Ruda Śląska',null,'Ruda_Śląska_nowa','m-czne Ruda Śląska','Blue Solar Ruda Śląska',6,3.0),
('Zabrze De Gaulle''a',null,'de_Gaullea','m-czne de Gaulle''a','Słoneczne Studio II sc - de Gaulle''a',5,3.0),
('Zabrze Dworcowa',null,'Dworcowa','m-czne Dworcowa','Blue Solar Studio - Zabrze Dworcowa',7,2.8) on conflict (nazwa) do nothing;
insert into czystosc_zadania(id,salon_id,nr,kiedy,zadania) values
('d1',null,1,'dzień','Umycie koszy na śmieci, krzeseł w kabinach
Umycie podajników na papier, wieszaka na folię, automatów
Umycie luster
Umycie CAŁEGO łóżka i wszystkich elementów, np. wiatrak, podest
Umycie drzwi i ścianek kabinowych (przetarcie nagłych zabrudzeń)'),
('d2',null,2,'dzień','Umycie lady i całego biurka
Umycie CAŁEJ wystawy z kosmetykami i witryn
Umycie akcesoriów w solarium, antyram (wszystkich elementów dodatkowych)'),
('d3',null,3,'dzień','Umycie foteli, sofy i stolika w poczekalni (+ kącik dla dzieci)'),
('d4',null,4,'dzień','Umycie umywalek, kafelek i całej toalety + dezynfekcja miski WC'),
('d5',null,5,'dzień','Odkurzenie i umycie trudniej dostępnych miejsc
Odkurzenie podłóg
Umycie podłóg + umycie mat podłogowych i podestów mopem
Posprzątanie, umycie, odświeżenie przed lokalem'),
('d6',null,6,'tydzień – wybierz jedno','Odkurzenie filtrów w urządzeniach'),
('d7',null,7,'tydzień – wybierz jedno','Posprzątanie pomieszczenia gospodarczego / kuchni'),
('d8',null,8,'tydzień – wybierz jedno','Uporządkowanie i umycie szafek w lokalu (frontów też)'),
('d9',null,9,'tydzień','Umycie lodówek wewnątrz i z zewnątrz oraz dystrybutora na wodę
Umycie dokładne mleczkiem drzwi i ścianek kabinowych'),
('d10',null,10,'tydzień','Umycie okien oraz parapetów wewnątrz i na zewnątrz lokalu
Zadbanie o roślinność przed lokalem i w lokalu (sztuczną też)'),
('d11',null,11,'tydzień','Umycie mat podłogowych dokładnie mleczkiem
Umycie mleczkiem podestów, na których stoją urządzenia opalające'),
('d12',null,12,'po kliencie','Dezynfekcja okularków i pudełek
Dezynfekcja górnej, dolnej oraz bocznej wewnętrznej pleksy
Dezynfekcja uchwytów metalowych i paneli dotykowych, tabliczki
Umycie krzeseł w kabinach, jeżeli powstanie nagłe zabrudzenie
Umycie miejscowe nagłych, widocznych zabrudzeń
Przetarcie podłogi w sytuacji zabrudzenia (zwłaszcza zimą)') on conflict (id) do nothing;
insert into ustawienia(klucz,wartosc,opis) values ('Folder rozpisek','1gvBVaMgcPnRYrclKSDjKXfYqX8tFJlbz','id folderu rozpisek na Dysku'),('Tolerancja różnic (zł)','0','Różnice mniejsze nie wymagają drugiego liczenia. 0 = każdy grosz.') on conflict (klucz) do nothing;
