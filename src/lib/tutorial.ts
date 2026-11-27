import type { Tool } from './canvas/engine'
import type { El, ShapeEl, StrokeEl, TextEl } from './types'
import { uid } from './util'

/** Una lección del tutorial: qué es, cómo se usa y con qué se practica. */
export interface Lesson {
  id: string
  /** Nombre del ícono (el mismo de la barra de herramientas). */
  icon: string
  title: string
  /** Una frase: para qué sirve. */
  intro: string
  steps: string[]
  /** Truquitos extra. */
  tips?: string[]
  /** Herramienta con la que empieza la práctica. */
  tool: Tool
  /** Herramientas que se ven en la barra de la práctica. */
  tools: (Tool | 'lapices')[]
  /** Qué hay en la hoja de práctica al empezar. */
  seed?: () => El[]
  /** Qué pedirle que haga en la práctica. */
  task: string
  /** Botón extra de la práctica. */
  extra?: 'stickers'
}

const INK = '#2b2328'

function text(x: number, y: number, t: string, size = 30, font: TextEl['font'] = 'nunito'): TextEl {
  return { type: 'text', id: uid(), x, y, w: 520, rotation: 0, text: t, font, size, color: INK, bold: false, italic: false, align: 'left' }
}

function shape(kind: ShapeEl['shape'], x: number, y: number, w: number, h: number, stroke: string, fill: string | null): ShapeEl {
  return { type: 'shape', id: uid(), shape: kind, x, y, w, h, rotation: 0, stroke, fill, strokeWidth: 3 }
}

/** Una onda hecha a mano, para tener algo que borrar o mover. */
function wave(x: number, y: number, w: number, color: string, size = 5): StrokeEl {
  const points: number[] = []
  for (let i = 0; i <= 40; i++) points.push(x + (w * i) / 40, y + Math.sin((i / 40) * Math.PI * 4) * 18, 0.5)
  return { type: 'stroke', id: uid(), tool: 'pluma', color, size, points, pressure: false }
}

export const LESSONS: Lesson[] = [
  {
    id: 'lapices',
    icon: 'pluma',
    title: 'Lápices',
    intro: 'Para escribir y dibujar a mano, como en un cuaderno de verdad.',
    steps: [
      'Toca el botón de los lápices en la barra de abajo.',
      'Arriba aparece el estuche: pluma, pluma fina, lápiz, crayón, pincel, caligrafía, acuarela, neón y brillitos.',
      'Elige un color y mueve la barrita para hacerlo más grueso o más delgado.',
      'Dibuja con tu lápiz o con el dedo.',
    ],
    tips: ['Con dos dedos a la vez deshaces lo último; con tres, lo rehaces.', 'Si te equivocas, el botón de la flechita para atrás (arriba) también deshace.'],
    tool: 'pluma',
    tools: ['lapices'],
    task: 'Prueba cada lápiz del estuche y escribe tu nombre con el que más te guste ✏️',
  },
  {
    id: 'figuras-magicas',
    icon: 'estrella',
    title: 'Figuras perfectas',
    intro: 'Dibuja un círculo, un cuadro o una línea a mano y se endereza solo.',
    steps: [
      'Con la pluma, dibuja un círculo, un cuadro, un triángulo o una línea.',
      'Al terminar, no levantes el lápiz: déjalo quieto un momentito.',
      'Cuando la figura se vea derechita, levanta el lápiz y ya.',
      'Si sigues moviendo el lápiz, no pasa nada: sigue siendo tu trazo normal.',
    ],
    tips: ['Se puede apagar en Ajustes → Lápiz y gestos → Figuras perfectas.'],
    tool: 'pluma',
    tools: ['lapices'],
    task: 'Dibuja un círculo y una línea, y deja el lápiz quieto al final de cada uno ⭐',
  },
  {
    id: 'marcatextos',
    icon: 'resaltador',
    title: 'Marcatextos mágico',
    intro: 'Resalta parejito, aunque tu mano tiemble.',
    steps: [
      'Toca el marcatextos mágico (el de las chispitas).',
      'Arriba elige el modo: fondo, subrayar, marco, contorno de letras o contorno sin fondo.',
      'Pásalo por encima de lo que quieras resaltar.',
      'Queda seleccionado: si cambias el color, el grosor o el modo arriba, cambia lo que acabas de resaltar.',
    ],
    tips: ['Para resaltar otra cosa, toca un lugar vacío y vuelve a pasar el marcatextos.'],
    tool: 'resaltador',
    tools: ['resaltador', 'marcador'],
    seed: () => [text(40, 40, 'Resalta esta frase ✨'), text(40, 130, 'y prueba otro modo en esta', 30, 'caveat'), wave(40, 240, 300, '#7aa7e0')],
    task: 'Resalta las frases y prueba los 5 modos. Luego cambia el color de lo que resaltaste 🖍️',
  },
  {
    id: 'borrador',
    icon: 'borrador',
    title: 'Borrador',
    intro: 'Para quitar lo que no te gustó.',
    steps: [
      'Toca el borrador.',
      'Arriba elige si borra el trazo entero (de un toque) o solo la parte que tocas.',
      'Pásalo por encima de lo que quieras borrar.',
    ],
    tips: ['Si borraste de más, deshaz con dos dedos o con la flechita.'],
    tool: 'borrador',
    tools: ['borrador', 'lapices'],
    seed: () => [wave(40, 60, 360, '#e46a5e'), wave(40, 140, 360, '#6cc4a4', 8), wave(40, 220, 360, '#b88ee0', 12)],
    task: 'Borra la onda roja entera, y luego solo un pedacito de la morada 🧽',
  },
  {
    id: 'lazo',
    icon: 'lazo',
    title: 'Lazo (seleccionar)',
    intro: 'Para mover, girar, agrandar o cambiarle el color a lo que ya hiciste.',
    steps: [
      'Toca el lazo.',
      'Dibuja un círculo alrededor de lo que quieras elegir (o tócalo una vez).',
      'Arrastra para moverlo. Usa el puntito de arriba para girarlo y el cuadrito de la esquina para hacerlo más grande.',
      'En la barrita que aparece puedes cambiarle el color, duplicarlo, borrarlo o volverlo sticker.',
    ],
    tips: ['Con cualquier lápiz, un doble toque rápido sobre algo también lo selecciona. Al soltarlo vuelves a tu lápiz.'],
    tool: 'lazo',
    tools: ['lazo', 'lapices'],
    seed: () => [shape('corazon', 60, 50, 110, 100, '#e46a5e', '#fbd3d8'), shape('estrella', 230, 50, 110, 110, '#f2b25c', '#fde9c4'), wave(60, 220, 280, '#7aa7e0')],
    task: 'Mueve el corazón, gira la estrella y haz la onda más grande 🪢',
  },
  {
    id: 'figuras',
    icon: 'figura',
    title: 'Figuras',
    intro: 'Corazones, estrellas, círculos y más, ya perfectos.',
    steps: [
      'Toca el botón de figuras.',
      'Arriba elige la figura, el color del borde y si va rellena.',
      'Arrastra en la hoja para dibujarla del tamaño que quieras (o toca una vez para una normal).',
      'Queda seleccionada: cambia el color o la figura arriba y se cambia al momento.',
    ],
    tool: 'figura',
    tools: ['figura', 'lazo'],
    task: 'Haz un corazón relleno y una estrella grande 💖',
  },
  {
    id: 'lineas',
    icon: 'linea',
    title: 'Líneas y flechas',
    intro: 'Líneas rectas para subrayar, unir ideas o hacer flechas.',
    steps: ['Toca el botón de líneas.', 'Arriba elige el grosor, si lleva flecha o punto en las puntas y si va punteada.', 'Arrastra de un punto a otro.'],
    tool: 'linea',
    tools: ['linea', 'lazo'],
    seed: () => [text(40, 40, 'Idea 1', 28), text(330, 160, 'Idea 2', 28)],
    task: 'Une «Idea 1» con «Idea 2» con una flecha punteada ➡️',
  },
  {
    id: 'texto',
    icon: 'texto',
    title: 'Texto',
    intro: 'Escribe con el teclado y elige letras bonitas.',
    steps: [
      'Toca el botón de texto.',
      'Toca la hoja donde quieras escribir y escribe con el teclado.',
      'Arriba cambias la fuente, el tamaño y el color.',
      'Arrastra la pastillita de la derecha para hacer el cuadro más ancho o angosto.',
      'Toca afuera cuando termines.',
    ],
    tips: ['Para editar un texto que ya existe, tócalo con la herramienta de texto.'],
    tool: 'texto',
    tools: ['texto', 'lazo'],
    task: 'Escribe un título con una letra bonita y hazlo grande 🔤',
  },
  {
    id: 'magica',
    icon: 'magica',
    title: 'Lápiz mágico',
    intro: 'Escribe a mano y tu letra se convierte en texto bonito.',
    steps: [
      'Primero, en Ajustes → Escritura mágica, pega la llave del servicio que lee la letra (solo una vez).',
      'Toca el lápiz mágico.',
      'Escribe una palabra o frase y haz una pausa.',
      'Tu letra se convierte en texto con la fuente de tu estilo (cursiva, molde o mayúsculas).',
    ],
    tips: ['Arriba puedes elegir una letra fija para que todo salga con ella.'],
    tool: 'magica',
    tools: ['magica'],
    task: 'Escribe «hola» con tu letra y espera la magia ✨',
  },
  {
    id: 'stickers',
    icon: 'sticker',
    title: 'Stickers',
    intro: 'Moños, corazones, flores, animalitos y más para decorar.',
    steps: [
      'Toca el botón de stickers (en la nota está en la barra de abajo).',
      'Arriba están las secciones: desliza la barrita rosa para ver todas.',
      'Toca un sticker para ponerlo en la hoja.',
      'Con el lazo lo mueves, lo giras o lo haces más grande.',
    ],
    tips: ['Con el lazo puedes convertir lo que dibujaste en un sticker tuyo; aparece en la sección «Míos».'],
    tool: 'lazo',
    tools: ['lazo'],
    extra: 'stickers',
    task: 'Pon tres stickers y acomódalos bonito 🎀',
  },
  {
    id: 'mano',
    icon: 'mano',
    title: 'Moverte y hacer zoom',
    intro: 'La hoja es grande: muévete por ella y acércate para los detalles.',
    steps: [
      'Con dos dedos: júntalos o sepáralos para alejar o acercar, y arrástralos para moverte.',
      'O toca la mano y arrastra con un dedo.',
      'En la computadora: la rueda del mouse mueve la hoja; con Ctrl hace zoom.',
    ],
    tips: ['Arriba en la nota, «Ver todo» acomoda el zoom para ver todo lo que hay.'],
    tool: 'mano',
    tools: ['mano', 'lapices'],
    seed: () => [text(40, 40, 'Acércate para ver el secreto…', 28), text(640, 520, 'te quiero mucho ♡', 10, 'caveat')],
    task: 'Encuentra el mensaje chiquito escondido en la hoja 🔍',
  },
]
