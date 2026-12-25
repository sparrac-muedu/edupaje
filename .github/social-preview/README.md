# Social preview

Fuente editable de la imagen de vista previa social del repositorio (`social-preview.png`, 1280×640).

## Requisitos

- [Typst](https://typst.app/) instalado y disponible en `PATH`.
- Fuente **Inter** instalada en el sistema (la plantilla la usa como `font: "Inter"`).

## Generar la imagen

Desde este directorio:

```bash
./build-social-preview.sh
```

Modo watch (regenera al guardar):

```bash
./build-social-preview.sh watch
```

El script compila `social-preview.typ` y genera `social-preview.png`.

## Publicación en GitHub

El PNG del repositorio **no se aplica automáticamente**. Para usarlo como tarjeta social hay que subirlo manualmente en GitHub: **Settings → General → Social preview → Edit → Upload an image**.
