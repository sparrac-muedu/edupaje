
#set page(
  width: 1280pt,
  height: 640pt,
  margin: 40pt,
  fill: rgb("#EA580C"),
)

#set text(
  font: "Inter",
  fill: rgb("#1A0F08"),
)

#set par(
  leading: 0.8em,
  spacing: 0pt,
)

#grid(
  columns: (300pt, 2pt, 1fr),
  column-gutter: 20pt,
  rows: (560pt,),

  // Icono
  [
    #align(center + horizon)[
      #block(
        width: 260pt,
        height: 260pt,
        radius: 60pt,
        fill: white,
        inset: 12pt,
      )[
        #image("/icon.svg", width: 100%)
      ]
    ]
  ],

  // Separador
  [
    #align(center + horizon)[
      #rect(
        width: 2pt,
        height: 380pt,
        radius: 2pt,
        fill: rgb("#ffffff99"),
      )
    ]
  ],

  // Identidad y descripción
  [
    #align(left + horizon)[
      #block[
        #text(
          size: 110pt,
          weight: "extrabold",
          top-edge: "cap-height",
          bottom-edge: "baseline",
        )[EduPaje]

        #v(18pt)

        #rect(
          width: 200pt,
          height: 4pt,
          radius: 2pt,
          fill: white,
        )

        #v(18pt)

        #text(size: 28pt)[
          Cuaderno docente
        ]
        
        #v(18pt)

        #text(size: 28pt)[
          Horario, asistencia, calificaciones y citas
        ]

        #v(18pt)

        #text(
          size: 20pt,
          fill: rgb("#3B1D0C"),
        )[
          PWA offline-first · sin servidores
        ]
      ]
    ]
  ],
)

// Pie de página

#place(
  bottom + right,
  dx: -80pt,
  dy: -60pt,
)[
  #text(
    size: 24pt,
    fill: rgb("#3B1D0C"),
  )[
    Vanilla JS · HTML, CSS y JavaScript
  ]
]
