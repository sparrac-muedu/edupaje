# Datos de demostración de EduPaje

Conjunto de datos **ficticio y determinista** para probar de punta a punta la importación de una copia de seguridad JSON y la carga posterior de un ZIP de fotos por NRE.

> **Aviso importante:** los nombres corresponden a personajes históricos, pero todos los NRE, expedientes, fechas de nacimiento, notas, asistencia, tareas, citas y observaciones son **inventados**. No contiene ningún dato real de alumnado. No se añaden alumnos al estado inicial ni a los datos por defecto de la aplicación; este directorio queda fuera del bundle y del precacheo del service worker.

## Contenido

- `backup.json`: copia de seguridad con `app: "EduPaje"`, `version: "2.1"`, `schemaVersion: 2` y `exportedAt` fijo (`2026-12-23T09:00:00.000Z`). Incluye 25 franjas de horario (Lun–Vie sin solapamientos), 3 grupos de 8 alumnos (24 en total), tareas, diario de sesiones, 5 citas, 6 eventos de calendario (con notas), configuración y actividades/valores de calificaciones E1–E3 y R1–RF.
- `photos/<NRE>.jpg`: 24 retratos recortados a 400×400 px (JPEG sRGB, sin metadatos), con nombre igual al NRE de cada alumno.
- `photos.zip`: las mismas 24 imágenes en la raíz del ZIP (`<NRE>.jpg`), con entradas y marcas de tiempo fijas. Es el archivo que se carga en la app desde *Fotos de Plumier (ZIP)*.
- `generate.mjs`: generador sin dependencias npm nuevas (Node + ImageMagick `magick`/`convert`), semilla fija `20261223`, URLs y SHA256 verificados.
- `verify.test.cjs`: pruebas que cargan `backup.json` por el código real de importación de `index.html` y abren `photos.zip` comprobando la correspondencia exacta NRE ↔ alumnos.

Los artefactos generados (`backup.json`, `photos.zip` y el bundle `edupaje-demo-data.zip`) se publican como assets en las releases de GitHub (workflow `.github/workflows/demo-data-release.yml`), además de poder generarse localmente.

## Cómo usarlo en la aplicación

1. Abre la app en un servidor estático (`python3 -m http.server 8000`).
2. En *Ajustes → Copias de seguridad*, importa `demo-data/backup.json` y confirma.
3. En *Fotos de Plumier (ZIP)*, selecciona `demo-data/photos.zip`. Las fotos se vinculan por coincidencia exacta de `student.nre` con el nombre de archivo (`<NRE>.jpg`).
4. Para volver a tus datos reales, importa tu propia copia de seguridad JSON (y, si procede, tu ZIP de fotos).

## Cómo regenerar y verificar

```sh
node demo-data/generate.mjs
node --test demo-data/verify.test.cjs
node --test tests/*.test.cjs
```

El primer comando descarga cada retrato desde la URL fijada si no está en `demo-data/.cache-fuentes/`, comprueba su SHA256 y recorta a 400×400. Si no hay red y falta algún archivo en la caché, el generador **se detiene** en lugar de inventar imágenes.

## Sustituciones y criterio de selección

- **Hipatia → Sophie Germain → Laura Bassi (`9000014`):** Hipatia no tiene retrato realizado del natural. Se propuso Sophie Germain, pero en Wikimedia Commons solo hay retratos conmemorativos póstumos (el de Berthe Chégaray es de 1896, 65 años después de su muerte) o de autor/fecha desconocidos. Se ha sustituido finalmente por **Laura Bassi**, científica y matemática del siglo XVIII, con retrato pintado del natural por Carlo Vandi (c. 1750).
- **Christopher Marlowe → Voltaire (`9000004`):** no existe retrato autentificado del natural de Marlowe; los que circulan son posteriores o atribuidos. Se sustituye por Voltaire, con retrato de la época según Maurice Quentin de La Tour (1736).
- Algunos retratos del grupo de Letras son **atribuidos o copias de época** (Cervantes atribuido a Juan de Jáuregui, Shakespeare atribuido a John Taylor, Quevedo copia de Velázquez); se ha priorizado en todos los casos la imagen más cercana al natural y marcada `Public domain` en Commons. No se ha usado ninguna imagen con licencia CC BY-SA.

## Procedencia y licencias de las imágenes

Todas las fuentes son archivos de [Wikimedia Commons](https://commons.wikimedia.org/) cuya ficha indica **Public domain** (dominio público). Se enlaza la miniatura exacta descargada y se registra el SHA256 del binario fuente para garantizar la reproducibilidad.

| NRE | Personaje | Grupo | Archivo en Commons | Autor | Fecha | Licencia | Fuente | SHA256 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 9000001 | Miguel de Cervantes | Grupo A - Letras | `Cervantes Jáuregui.jpg` | Atribuido a Juan de Jáuregui | c. 1600 | Public domain | [Commons](https://upload.wikimedia.org/wikipedia/commons/thumb/0/09/Cervantes_J%C3%A1uregui.jpg/960px-Cervantes_J%C3%A1uregui.jpg) | `036607ce0973d4d8a2a33145a6c951aeaa56080ed5b564ac4fdd7ba01ef7099c` |
| 9000002 | William Shakespeare | Grupo A - Letras | `William Shakespeare by John Taylor, edited.jpg` | Atribuido a John Taylor | 1611 | Public domain | [Commons](https://upload.wikimedia.org/wikipedia/commons/thumb/2/21/William_Shakespeare_by_John_Taylor%2C_edited.jpg/960px-William_Shakespeare_by_John_Taylor%2C_edited.jpg) | `2947bbce6ddc40b39e014d318f8a9c7e79c066e1012f39d26177cc07f5d03cdf` |
| 9000003 | Francisco de Quevedo | Grupo A - Letras | `Quevedo (copia de Velázquez).jpg` | Atribuido a Juan van der Hamen (copia de Velázquez) | mediados s. XVII | Public domain | [Commons](https://upload.wikimedia.org/wikipedia/commons/thumb/5/5e/Quevedo_%28copia_de_Vel%C3%A1zquez%29.jpg/960px-Quevedo_%28copia_de_Vel%C3%A1zquez%29.jpg) | `91f63f7e57b2fe8eb9670c26d127d863f2c6d73912eaf2cdd145f27636f58487` |
| 9000004 | Voltaire | Grupo A - Letras | `François-Marie Arouet, dit Voltaire (1694-1778) portrait (A).jpg` | Según Maurice Quentin de La Tour | c. 1737 (original de 1736) | Public domain | [Commons](https://upload.wikimedia.org/wikipedia/commons/thumb/a/a4/Fran%C3%A7ois-Marie_Arouet%2C_dit_Voltaire_%281694-1778%29_portrait_%28A%29.jpg/960px-Fran%C3%A7ois-Marie_Arouet%2C_dit_Voltaire_%281694-1778%29_portrait_%28A%29.jpg) | `6bc21731d05d385416048be3c457b91b0ed6586a2193ce64375e15374cc1cea9` |
| 9000005 | Jane Austen | Grupo A - Letras | `CassandraAusten-JaneAusten(c.1810) hires.jpg` | Cassandra Austen | c. 1810 | Public domain | [Commons](https://upload.wikimedia.org/wikipedia/commons/thumb/c/cc/CassandraAusten-JaneAusten%28c.1810%29_hires.jpg/960px-CassandraAusten-JaneAusten%28c.1810%29_hires.jpg) | `0c0d427384cd41ab572da10f1980c8f4b6c6ab8bcefd4251f28b00690c42325b` |
| 9000006 | Mary Shelley | Grupo A - Letras | `Mary Wollstonecraft Shelley Rothwell.tif` | Richard Rothwell | exhibido en 1840 | Public domain | [Commons](https://upload.wikimedia.org/wikipedia/commons/thumb/b/b4/Mary_Wollstonecraft_Shelley_Rothwell.tif/lossy-page1-960px-Mary_Wollstonecraft_Shelley_Rothwell.tif.jpg) | `902ddbea1d7e3924fb9d44f33d803b6711edb37e1955cc87a4cde905e9a59a86` |
| 9000007 | Francis Bacon | Grupo A - Letras | `Somer Francis Bacon.jpg` | Paul van Somer I | 1617 | Public domain | [Commons](https://upload.wikimedia.org/wikipedia/commons/thumb/5/5c/Somer_Francis_Bacon.jpg/960px-Somer_Francis_Bacon.jpg) | `65ffc40f5175c54a14bd1277f613c809291a00719f8ac60834eb95e000d00d4b` |
| 9000008 | Baruch Spinoza | Grupo A - Letras | `Spinoza.jpg` | Anónimo | 1665 | Public domain | [Commons](https://upload.wikimedia.org/wikipedia/commons/thumb/e/ea/Spinoza.jpg/960px-Spinoza.jpg) | `e258333faceb14a89b4e6e9b48136ddf193dffb039d83c4d688fd2bb4ba51ab4` |
| 9000009 | Isaac Newton | Grupo B - Ciencias | `Portrait of Sir Isaac Newton, 1689 (brightened).jpg` | Godfrey Kneller | 1689 | Public domain | [Commons](https://upload.wikimedia.org/wikipedia/commons/thumb/f/f7/Portrait_of_Sir_Isaac_Newton%2C_1689_%28brightened%29.jpg/960px-Portrait_of_Sir_Isaac_Newton%2C_1689_%28brightened%29.jpg) | `cb18522dd66aeb9af4ea63355ac03def6907f396d516f71ea1b331c5b763bfc4` |
| 9000010 | Leonhard Euler | Grupo B - Ciencias | `Leonhard Euler - Jakob Emanuel Handmann (Kunstmuseum Basel).jpg` | Jakob Emanuel Handmann | 1753 | Public domain | [Commons](https://upload.wikimedia.org/wikipedia/commons/thumb/f/f9/Leonhard_Euler_-_Jakob_Emanuel_Handmann_%28Kunstmuseum_Basel%29.jpg/960px-Leonhard_Euler_-_Jakob_Emanuel_Handmann_%28Kunstmuseum_Basel%29.jpg) | `b5175655ac288999d6b55572f9be638a1eb43b1a73120fb875a29003212221bb` |
| 9000011 | James Clerk Maxwell | Grupo B - Ciencias | `James-Clerk-Maxwell-1831-1879.jpg` | Fotógrafo desconocido (Smithsonian) | c. 1870 | Public domain | [Commons](https://upload.wikimedia.org/wikipedia/commons/b/b0/James-Clerk-Maxwell-1831-1879.jpg) | `7aa7e7ff61c76817c97ccba07bfe9fa239380a7adb34e99e59f08b001215cf25` |
| 9000012 | Ada Lovelace | Grupo B - Ciencias | `Ada Lovelace daguerreotype by Antoine Claudet 1843 - cropped.png` | Antoine Claudet | c. 1843 | Public domain | [Commons](https://upload.wikimedia.org/wikipedia/commons/4/4c/Ada_Lovelace_daguerreotype_by_Antoine_Claudet_1843_-_cropped.png) | `79b218905e9acb10efc3a2e781261f7dccbb00466790761642e9e0b9dec50eb0` |
| 9000013 | Marie Curie | Grupo B - Ciencias | `Marie Curie c. 1920s.jpg` | Henri Manuel | c. 1920 | Public domain | [Commons](https://upload.wikimedia.org/wikipedia/commons/thumb/c/c8/Marie_Curie_c._1920s.jpg/960px-Marie_Curie_c._1920s.jpg) | `e776f761207bee6092752f0445bd11eb41c5013c178332aa32812176ee0f3beb` |
| 9000014 | Laura Bassi | Grupo B - Ciencias | `Carlo Vandi - Ritratto di Laura Bassi - Museo Europeo degli Studenti.png` | Carlo Vandi | c. 1750 | Public domain | [Commons](https://upload.wikimedia.org/wikipedia/commons/c/c3/Carlo_Vandi_-_Ritratto_di_Laura_Bassi_-_Museo_Europeo_degli_Studenti.png) | `a1bb92b9c1dfeae3164bb03c340c6259c0ff9435e5d3f719d2c2f735054df792` |
| 9000015 | Émilie du Châtelet | Grupo B - Ciencias | `Emilie Chatelet portrait by Latour.jpg` | Maurice Quentin de La Tour | s. XVIII | Public domain | [Commons](https://upload.wikimedia.org/wikipedia/commons/b/ba/Emilie_Chatelet_portrait_by_Latour.jpg) | `85ec73d4047dc1b8b958aac648965d12aa1861acb68f295eb2a54583178dbc53` |
| 9000016 | Sofia Kovalévskaya | Grupo B - Ciencias | `Sofja Wassiljewna Kowalewskaja 1.jpg` | Desconocido | c. 1888 | Public domain | [Commons](https://upload.wikimedia.org/wikipedia/commons/f/f6/Sofja_Wassiljewna_Kowalewskaja_1.jpg) | `5241e396a8d2b158c4b8c310043cb0265d038615792e77f6af14bdfdc2962cd4` |
| 9000017 | Diego Velázquez | Grupo C - Artes | `Diego Velázquez Autorretrato 45 x 38 cm - Colección Real Academia de Bellas Artes de San Carlos - Museo de Bellas Artes de Valencia.jpg` | Diego Velázquez | c. 1650 | Public domain | [Commons](https://upload.wikimedia.org/wikipedia/commons/6/6c/Diego_Vel%C3%A1zquez_Autorretrato_45_x_38_cm_-_Colecci%C3%B3n_Real_Academia_de_Bellas_Artes_de_San_Carlos_-_Museo_de_Bellas_Artes_de_Valencia.jpg) | `c6284f217258877021e3fcd8be031c9bfea7da877061e912a4c9bea52887ca98` |
| 9000018 | Francisco de Goya | Grupo C - Artes | `Vicente López Portaña - el pintor Francisco de Goya.jpg` | Vicente López Portaña | 1826 | Public domain | [Commons](https://upload.wikimedia.org/wikipedia/commons/thumb/b/bf/Vicente_L%C3%B3pez_Porta%C3%B1a_-_el_pintor_Francisco_de_Goya.jpg/960px-Vicente_L%C3%B3pez_Porta%C3%B1a_-_el_pintor_Francisco_de_Goya.jpg) | `1e2daf8a40d02b21f86826c35e417b65cfb0a1a65e1a6f89a2fe6a1675b6ca27` |
| 9000019 | Artemisia Gentileschi | Grupo C - Artes | `Self-portrait as the Allegory of Painting (La Pittura) - Artemisia Gentileschi.jpg` | Artemisia Gentileschi | 1638-1639 | Public domain | [Commons](https://upload.wikimedia.org/wikipedia/commons/thumb/0/05/Self-portrait_as_the_Allegory_of_Painting_%28La_Pittura%29_-_Artemisia_Gentileschi.jpg/960px-Self-portrait_as_the_Allegory_of_Painting_%28La_Pittura%29_-_Artemisia_Gentileschi.jpg) | `f89d667b369c8859a45488c79943d8f2d43de33f5fd18f711119368edef66e65` |
| 9000020 | Rembrandt van Rijn | Grupo C - Artes | `Rembrandt van Rijn - Self-Portrait - Google Art Project.jpg` | Rembrandt | 1659 | Public domain | [Commons](https://upload.wikimedia.org/wikipedia/commons/thumb/b/bd/Rembrandt_van_Rijn_-_Self-Portrait_-_Google_Art_Project.jpg/960px-Rembrandt_van_Rijn_-_Self-Portrait_-_Google_Art_Project.jpg) | `576c4daea509a98a0f9dcdd0d3952500f24f208b7ad96b6f35737d3be1d22aa5` |
| 9000021 | Miguel Ángel Buonarroti | Grupo C - Artes | `Michelangelo Daniele da Volterra (dettaglio).jpg` | Atribuido a Daniele da Volterra | c. 1545 | Public domain | [Commons](https://upload.wikimedia.org/wikipedia/commons/thumb/0/02/Michelangelo_Daniele_da_Volterra_%28dettaglio%29.jpg/960px-Michelangelo_Daniele_da_Volterra_%28dettaglio%29.jpg) | `f1050ce3cd1a69df7a9101bd08e93ae7ebe4eb8e8e6f3d5bf60823bca8557bf0` |
| 9000022 | Wolfgang Amadeus Mozart | Grupo C - Artes | `The Mozart Family - Wolfgang Amadeus Mozart headshot.jpg` | Johann Nepomuk della Croce | c. 1780 | Public domain | [Commons](https://upload.wikimedia.org/wikipedia/commons/thumb/a/ad/The_Mozart_Family_-_Wolfgang_Amadeus_Mozart_headshot.jpg/960px-The_Mozart_Family_-_Wolfgang_Amadeus_Mozart_headshot.jpg) | `81f7ea37b6592214f98558402b2cd03d4c1db0d41aa3804e4b0fc8aa651cf098` |
| 9000023 | Ludwig van Beethoven | Grupo C - Artes | `Joseph Karl Stieler's Beethoven mit dem Manuskript der Missa solemnis.jpg` | Joseph Karl Stieler | 1820 | Public domain | [Commons](https://upload.wikimedia.org/wikipedia/commons/thumb/6/6e/Joseph_Karl_Stieler's_Beethoven_mit_dem_Manuskript_der_Missa_solemnis.jpg/960px-Joseph_Karl_Stieler's_Beethoven_mit_dem_Manuskript_der_Missa_solemnis.jpg) | `2e6e31a0f63b69dede7f89e644a7f6e2b29c1a55538fc6177e2f5c482513aeb3` |
| 9000024 | Johann Sebastian Bach | Grupo C - Artes | `Johann Sebastian Bach.jpg` | Elias Gottlob Haussmann | 1748 | Public domain | [Commons](https://upload.wikimedia.org/wikipedia/commons/thumb/6/6a/Johann_Sebastian_Bach.jpg/960px-Johann_Sebastian_Bach.jpg) | `11883cf3ef5841686ec62b45806abb2eef2c983dc056c9a2df4fcc460163d516` |
