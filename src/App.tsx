import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { motion, useScroll, useSpring, type Variants } from 'framer-motion'

const ease: [number, number, number, number] = [0.16, 1, 0.3, 1]

const WHATSAPP = 'https://chat.whatsapp.com/FpfGOTasg242nFuasJfpvW'
const INSTAGRAM = 'https://www.instagram.com/aniraas_boutique/'

const BAG_KEY = 'aniraas-bag-v1'
const SAVED_KEY = 'aniraas-saved-v1'
const ORDER_KEY = 'aniraas-order-v1'
const RECENT_KEY = 'aniraas-recent-v1'
const SEARCH_KEY = 'aniraas-searches-v1'
const SIZE_KEY = 'aniraas-size-v1'
const COMPARE_KEY = 'aniraas-compare-v1'
const NOTE_KEY = 'aniraas-note-v1'
const REF_KEY = 'aniraas-ref-v1'

type OrderInfo = { name: string; phone: string; area: string; note: string }
const emptyOrder: OrderInfo = { name: '', phone: '', area: '', note: '' }

type InstallEvent = Event & { prompt: () => Promise<void> }

/** A plain web address for one piece, e.g. ?item=premium-satin-hijab. */
const slugOf = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')

const reveal: Variants = {
  hidden: { opacity: 0, y: 30, filter: 'blur(10px)' },
  show: (i: number = 0) => ({
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: { duration: 1.05, delay: i * 0.08, ease },
  }),
}

function readStore<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function writeStore(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* storage can be full or blocked */
  }
}

type Kind = 'hijab' | 'print' | 'pins'

type Piece = {
  n: string
  name: string
  line: string
  price: string
  note: string
  detail: string
  tag: string
  kind: Kind
  img: string
  alt: string
}

/** The six pieces from the shop page. Names match the Instagram highlights. */
const pieces: Piece[] = [
  {
    n: '01',
    name: '2m Chiffon Hijab',
    line: 'Two metres · light chiffon',
    price: 'Ask price',
    note: 'Our best-known hijab. Two metres of soft chiffon, in many colours.',
    detail:
      'Two metres of soft chiffon. Long enough to wrap and drape, and light enough for a full day. Ask us for the colours we have now.',
    tag: '2m chiffon',
    kind: 'hijab',
    img: '/images/chiffon.jpg',
    alt: 'Folded chiffon hijabs in blush, ivory and sage on a cream cloth',
  },
  {
    n: '02',
    name: 'Premium Satin Hijab',
    line: 'Satin with a soft shine',
    price: 'Ask price',
    note: 'Smooth satin for evenings and special days. It falls with a soft shine.',
    detail:
      'Smooth satin with a soft shine. It falls well and suits evenings and special days. Ask us for the colours in the shop.',
    tag: 'Premium satin',
    kind: 'hijab',
    img: '/images/satin.jpg',
    alt: 'Champagne satin hijab draped over a pale oak stand',
  },
  {
    n: '03',
    name: 'Jersey Hijab',
    line: 'Soft stretch jersey',
    price: 'Ask price',
    note: 'Stretch jersey that holds its shape through the day.',
    detail:
      'Stretch jersey that holds its shape. It stays neat through the day and needs no iron. A good choice for work and school.',
    tag: 'Jerseys hijab',
    kind: 'hijab',
    img: '/images/jersey.jpg',
    alt: 'Dusty rose jersey hijab draped on a travertine plinth',
  },
  {
    n: '04',
    name: 'Cotton Hijab',
    line: 'Breathable cotton',
    price: 'Ask price',
    note: 'Light cotton, made for hot Lusaka days.',
    detail:
      'Light cotton that lets the air through. A good choice for hot Lusaka days. Ask us for the colours in the shop.',
    tag: 'Cotton hijab',
    kind: 'hijab',
    img: '/images/cotton.jpg',
    alt: 'Folded sand beige cotton hijab on a pale travertine surface',
  },
  {
    n: '05',
    name: 'Digital Print Hijab',
    line: 'Printed chiffon',
    price: 'Ask price',
    note: 'Chiffon with fine digital prints. New prints come in often.',
    detail:
      'Chiffon with fine digital prints. New prints arrive often, so ask us what is in the shop this week.',
    tag: 'Digital print',
    kind: 'print',
    img: '/images/print.jpg',
    alt: 'Floral print chiffon hijab in cream and dusty rose',
  },
  {
    n: '06',
    name: 'Hijab Pins',
    line: 'Small pins that hold',
    price: 'Ask price',
    note: 'Pins to keep your hijab neat and in place, with no marks.',
    detail:
      'Pins that keep your hijab neat and in place. They leave no marks on the fabric. A small finish to every wrap.',
    tag: 'Hijab pins',
    kind: 'pins',
    img: '/images/pins.jpg',
    alt: 'Gold hijab pins on folded blush silk',
  },
]

const filters = [
  { id: 'all', label: 'All pieces' },
  { id: 'hijab', label: 'Hijabs' },
  { id: 'print', label: 'Printed' },
  { id: 'pins', label: 'Pins' },
] as const

type FilterId = (typeof filters)[number]['id']

/** The photo cards in the lookbook. Captions use the highlight names. */
const shelf = [
  {
    name: '2m chiffon',
    note: 'Two metres, light and soft',
    img: '/images/chiffon.jpg',
    alt: 'Folded chiffon hijabs in blush, ivory and sage on a cream cloth',
    w: 880,
    h: 1184,
  },
  {
    name: 'Premium satin',
    note: 'A soft shine for special days',
    img: '/images/satin.jpg',
    alt: 'Champagne satin hijab draped over a pale oak stand',
    w: 880,
    h: 1184,
  },
  {
    name: 'Jerseys hijab',
    note: 'Soft stretch, holds its shape',
    img: '/images/jersey.jpg',
    alt: 'Dusty rose jersey hijab draped on a travertine plinth',
    w: 880,
    h: 1184,
  },
  {
    name: 'Cotton hijab',
    note: 'Cool and breathable',
    img: '/images/cotton.jpg',
    alt: 'Folded sand beige cotton hijab on a pale travertine surface',
    w: 880,
    h: 1184,
  },
  {
    name: 'Digital print',
    note: 'Fine prints on chiffon',
    img: '/images/print.jpg',
    alt: 'Floral print chiffon hijab in cream and dusty rose',
    w: 880,
    h: 1184,
  },
  {
    name: 'Hijab pins',
    note: 'The small finish to every wrap',
    img: '/images/pins.jpg',
    alt: 'Gold hijab pins on folded blush silk',
    w: 880,
    h: 1184,
  },
  {
    name: 'In stock',
    note: 'This is what is on the shelf',
    img: '/images/store.jpg',
    alt: 'Pale oak shelves with folded hijabs in blush, cream and sage',
    w: 900,
    h: 669,
  },
]

/** The exact highlight names on @aniraas_boutique. */
const highlights = [
  '2m chiffon',
  'In stock',
  'Hijab pins',
  'Lip care',
  'Digital print',
  'Premium satin',
  'Jerseys hijab',
  'Cotton hijab',
  'Reviews',
  'Delivery’s',
]

const stats = [
  { value: '2 m', label: 'Chiffon length' },
  { value: 'K125', label: 'Lip care set' },
  { value: 'Lusaka', label: 'Shop location' },
]

const promises = [
  { n: '01', title: 'Order on WhatsApp', note: 'Send a message to see what is in stock.' },
  { n: '02', title: 'Delivery', note: 'Ask us for the delivery fee to your area.' },
  { n: '03', title: 'Reviews', note: 'Read real customer words in our Reviews highlight.' },
]

/** Three plain steps for the strip near the top of the page. */
const howTo = [
  'Pick what you like from the collection.',
  'Add it to the bag, or ask us on WhatsApp.',
  'Send us your order. We confirm the colours, price and delivery.',
]

const faqs = [
  {
    q: 'How do I see the price of a piece?',
    a: 'Send us a message on WhatsApp with the name of the piece. We will send you the price and the colours we have in the shop.',
  },
  {
    q: 'Where do you deliver?',
    a: 'We are in Lusaka. Send us your area and we will tell you the delivery fee. Ask us about delivery to other towns in Zambia.',
  },
  {
    q: 'How long does delivery take?',
    a: 'This depends on your area. Ask us when you send your order and we will tell you the day.',
  },
  {
    q: 'How do I pay?',
    a: 'Ask us for the payment methods when you send your order. We confirm your order first, then you pay.',
  },
  {
    q: 'Can I see the real colours?',
    a: 'Yes. Our Instagram page and the “In stock” highlight show the colours we have now. You can also ask us to send a photo.',
  },
]

/** Three simple ways to choose a piece. The picks follow the fabric notes above. */
const occasions = [
  {
    id: 'everyday',
    label: 'Everyday',
    note: 'Light fabric that stays cool on a hot Lusaka day.',
    picks: ['2m Chiffon Hijab', 'Cotton Hijab'],
  },
  {
    id: 'work',
    label: 'Work or school',
    note: 'Stretchy and neat. It holds its shape and needs no iron.',
    picks: ['Jersey Hijab', '2m Chiffon Hijab'],
  },
  {
    id: 'special',
    label: 'A special day',
    note: 'A soft shine and a fine print, for a dressed-up look.',
    picks: ['Premium Satin Hijab', 'Digital Print Hijab'],
  },
] as const

/** General care for the fabrics we sell. The label on the piece is the final word. */
const care = [
  {
    fabric: 'Chiffon',
    body: 'Hand wash in cool water with a little soap. Squeeze the water out, do not twist. Dry in the shade. Press on a low heat.',
  },
  {
    fabric: 'Satin',
    body: 'Hand wash in cool water. Do not wring. Hang it to dry away from the sun. Press inside out on a low heat.',
  },
  {
    fabric: 'Jersey',
    body: 'Wash cool in a wash bag. Do not tumble dry. It needs no iron.',
  },
  {
    fabric: 'Cotton',
    body: 'Wash cool. Iron while it is a little damp for a smooth finish.',
  },
]

/** Short notes for the top bar. Each one repeats what the page already says. */
const notes = [
  'New digital prints arrive often. Ask for this week’s colours.',
  'Lip care set · K125. Ask the price of any other piece.',
  'We send orders from Lusaka to towns across Zambia.',
]

/** The colours in the shop photos, and our deep green. */
const palette = [
  { name: 'Blush', hex: '#d9a7a0' },
  { name: 'Ivory', hex: '#f1e8da' },
  { name: 'Champagne', hex: '#d8bd97' },
  { name: 'Sage', hex: '#a3b096' },
  { name: 'Sand', hex: '#cdb69c' },
  { name: 'Deep green', hex: '#2f4a3b' },
]

/** The second step in “Help me choose”. It narrows the picks by fabric feel. */
const fabrics = [
  { id: 'any', label: 'Any fabric', note: '' },
  { id: 'soft', label: 'Soft drape', note: 'Chiffon and satin fall well and feel smooth.' },
  { id: 'cool', label: 'Light and cool', note: 'Cotton and jersey let the air through.' },
  { id: 'print', label: 'A fine print', note: 'Chiffon with a digital print, for a patterned look.' },
] as const

const fabricPicks: Record<string, string[]> = {
  soft: ['Premium Satin Hijab', '2m Chiffon Hijab'],
  cool: ['Cotton Hijab', 'Jersey Hijab'],
  print: ['Digital Print Hijab', 'Hijab Pins'],
}

const shortcuts = [
  { keys: '/', what: 'Jump to the search box' },
  { keys: 'Esc', what: 'Close a window, or clear the search' },
  { keys: '?', what: 'Show this list' },
  { keys: '← →', what: 'Move a large photo' },
  { keys: 'b', what: 'Open your bag' },
]

const navLinks = [
  { id: 'collection', label: 'Collection' },
  { id: 'lookbook', label: 'Lookbook' },
  { id: 'faq', label: 'Questions' },
  { id: 'story', label: 'Our story' },
  { id: 'contact', label: 'Contact' },
]

function Spotlight() {
  useEffect(() => {
    const el = document.querySelector<HTMLElement>('.spotlight')
    if (!el) return
    const move = (event: PointerEvent) => {
      el.style.transform = `translate3d(${event.clientX - 320}px, ${event.clientY - 320}px, 0)`
    }
    window.addEventListener('pointermove', move)
    return () => window.removeEventListener('pointermove', move)
  }, [])
  return <div className="spotlight" aria-hidden="true" />
}

/** The real time in Lusaka, so a customer can see the local hour. */
function LusakaClock() {
  const [time, setTime] = useState('')

  useEffect(() => {
    const tick = () => {
      try {
        setTime(
          new Intl.DateTimeFormat('en-GB', {
            timeZone: 'Africa/Lusaka',
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
          }).format(new Date()),
        )
      } catch {
        setTime('')
      }
    }
    tick()
    const timer = window.setInterval(tick, 20000)
    return () => window.clearInterval(timer)
  }, [])

  if (!time) return null

  return (
    <span className="nav__clock" title="Time in Lusaka, Zambia">
      <span className="nav__clock-dot" aria-hidden="true" />
      Lusaka {time}
    </span>
  )
}

function Nav({
  bagCount,
  active,
  compareCount,
  onOpenBag,
  onOpenCompare,
  onOpenMenu,
  onOrder,
}: {
  bagCount: number
  active: string
  compareCount: number
  onOpenBag: () => void
  onOpenCompare: () => void
  onOpenMenu: () => void
  onOrder: (event: ReactMouseEvent<HTMLAnchorElement>) => void
}) {
  const [solid, setSolid] = useState(false)

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 28)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header className={`nav ${solid ? 'nav--solid' : ''}`}>
      <a className="brand" href="#top" aria-label="Aniraas Boutique home">
        <span className="brand__mark" aria-hidden="true">
          A
        </span>
        <span className="brand__name">
          Aniraas
          <span>Boutique</span>
        </span>
      </a>
      <nav className="nav__links" aria-label="Main">
        {navLinks.map((link) => (
          <a
            key={link.id}
            href={`#${link.id}`}
            className={active === link.id ? 'is-active' : ''}
            aria-current={active === link.id ? 'true' : undefined}
          >
            {link.label}
          </a>
        ))}
      </nav>
      <div className="nav__right">
        <LusakaClock />
        <button
          className={`nav__cmp ${compareCount ? 'is-on' : ''}`}
          type="button"
          onClick={onOpenCompare}
          aria-label={`Compare pieces, ${compareCount} of 2 chosen`}
        >
          <span aria-hidden="true">⇄</span>
          {compareCount ? <span className="nav__cmp-n">{compareCount}</span> : null}
        </button>
        <button className="nav__bag" type="button" onClick={onOpenBag} aria-label={`Open bag, ${bagCount} items`}>
          <span className="nav__bag-label">Bag</span>
          <span className="nav__bag-count">{bagCount}</span>
        </button>
        <a
          className="nav__cta"
          href={WHATSAPP}
          target="_blank"
          rel="noreferrer"
          onClick={onOrder}
        >
          Order on WhatsApp
        </a>
        <button
          className="nav__menu"
          type="button"
          onClick={onOpenMenu}
          aria-label="Open the page menu"
        >
          <span aria-hidden="true">☰</span>
        </button>
      </div>
    </header>
  )
}

/** A stack of real product photos. It leans toward the pointer. */
function HeroStack() {
  const ref = useRef<HTMLDivElement>(null)

  const move = (event: ReactPointerEvent<HTMLDivElement>) => {
    const el = ref.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const x = (event.clientX - rect.left) / rect.width - 0.5
    const y = (event.clientY - rect.top) / rect.height - 0.5
    el.style.setProperty('--rx', `${(-y * 7).toFixed(2)}deg`)
    el.style.setProperty('--ry', `${(x * 9).toFixed(2)}deg`)
    el.style.setProperty('--mx', `${(x * 12).toFixed(1)}px`)
    el.style.setProperty('--my', `${(y * 12).toFixed(1)}px`)
  }

  const reset = () => {
    const el = ref.current
    if (!el) return
    el.style.setProperty('--rx', '0deg')
    el.style.setProperty('--ry', '0deg')
    el.style.setProperty('--mx', '0px')
    el.style.setProperty('--my', '0px')
  }

  return (
    <div
      className="stack"
      ref={ref}
      onPointerMove={move}
      onPointerLeave={reset}
      aria-label="Photos from the shop"
      role="group"
    >
      <span className="stack__ring" aria-hidden="true">
        <span>2m</span>
      </span>
      <figure className="stack__card stack__card--back">
        <img
          src="/images/pins.jpg"
          alt="Gold hijab pins on folded blush silk"
          width={880}
          height={1184}
          loading="eager"
        />
      </figure>
      <figure className="stack__card stack__card--mid">
        <img
          src="/images/jersey.jpg"
          alt="Dusty rose jersey hijab draped on a travertine plinth"
          width={880}
          height={1184}
          loading="eager"
        />
      </figure>
      <figure className="stack__card stack__card--main">
        <img
          src="/images/chiffon.jpg"
          alt="Folded chiffon hijabs in blush, ivory and sage on a cream cloth"
          width={880}
          height={1184}
          loading="eager"
        />
        <figcaption>
          <span>2m chiffon</span>
          <em>In stock now</em>
        </figcaption>
      </figure>
    </div>
  )
}

function PieceCard({
  piece,
  index,
  saved,
  compared,
  onSave,
  onCompare,
  onOpen,
  onAdd,
}: {
  piece: Piece
  index: number
  saved: boolean
  compared: boolean
  onSave: () => void
  onCompare: () => void
  onOpen: () => void
  onAdd: () => void
}) {
  const move = (event: ReactPointerEvent<HTMLElement>) => {
    const el = event.currentTarget
    const rect = el.getBoundingClientRect()
    const x = (event.clientX - rect.left) / rect.width - 0.5
    const y = (event.clientY - rect.top) / rect.height - 0.5
    el.style.setProperty('--ry', `${x * 6}deg`)
    el.style.setProperty('--rx', `${-y * 6}deg`)
    el.style.setProperty('--mx', `${(x + 0.5) * 100}%`)
    el.style.setProperty('--my', `${(y + 0.5) * 100}%`)
  }

  const reset = (event: ReactPointerEvent<HTMLElement>) => {
    const el = event.currentTarget
    el.style.setProperty('--ry', '0deg')
    el.style.setProperty('--rx', '0deg')
  }

  return (
    <motion.article
      className="card glass"
      variants={reveal}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: '-80px' }}
      custom={index}
      onPointerMove={move}
      onPointerLeave={reset}
    >
      <div className="card__art">
        <img
          src={piece.img}
          alt={piece.alt}
          width={880}
          height={1184}
          loading="lazy"
          decoding="async"
        />
        <span className="card__veil" aria-hidden="true" />
        <span className="card__shine" aria-hidden="true" />
        <button
          type="button"
          className={`card__save ${saved ? 'is-on' : ''}`}
          onClick={onSave}
          aria-pressed={saved}
          aria-label={saved ? `Remove ${piece.name} from saved` : `Save ${piece.name}`}
        >
          {saved ? '♥' : '♡'}
        </button>
        <button
          type="button"
          className={`card__cmp ${compared ? 'is-on' : ''}`}
          onClick={onCompare}
          aria-pressed={compared}
          aria-label={compared ? `Remove ${piece.name} from compare` : `Compare ${piece.name}`}
        >
          ⇄
        </button>
        <span className="card__tag">{piece.tag}</span>
      </div>
      <div className="card__body">
        <div className="card__row">
          <span className="card__n">{piece.n}</span>
          <span className="card__price">{piece.price}</span>
        </div>
        <h3>{piece.name}</h3>
        <p className="card__line">{piece.line}</p>
        <p className="card__note">{piece.note}</p>
        <div className="card__actions">
          <button type="button" className="card__view" onClick={onOpen}>
            View details <span aria-hidden="true">→</span>
          </button>
          <button type="button" className="card__add" onClick={onAdd} aria-label={`Add ${piece.name} to bag`}>
            + Bag
          </button>
        </div>
      </div>
    </motion.article>
  )
}

/** A 3D photo rail. Drag it, or use the arrows. Click a photo to make it large. */
function Shelf({ onOpen, onAsk }: { onOpen: (index: number) => void; onAsk: (text: string) => void }) {
  const [active, setActive] = useState(0)
  const startX = useRef<number | null>(null)
  const count = shelf.length
  const go = (dir: number) =>
    setActive((i) => Math.min(count - 1, Math.max(0, i + dir)))

  return (
    <div className="shelf">
      <div
        className="shelf__stage"
        role="group"
        aria-label="Lookbook photos"
        tabIndex={0}
        onPointerDown={(event) => {
          startX.current = event.clientX
        }}
        onPointerUp={(event) => {
          if (startX.current === null) return
          const dx = event.clientX - startX.current
          startX.current = null
          if (Math.abs(dx) > 42) go(dx < 0 ? 1 : -1)
        }}
        onPointerCancel={() => {
          startX.current = null
        }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowRight') go(1)
          if (event.key === 'ArrowLeft') go(-1)
        }}
      >
        {shelf.map((item, i) => {
          const off = i - active
          const far = Math.abs(off) > 2
          return (
            <figure
              key={item.name}
              className={`slide ${off === 0 ? 'is-active' : ''}`}
              aria-hidden={off !== 0}
              style={{
                transform: `translateX(calc(-50% + ${off * 54}%)) translateZ(${
                  -Math.abs(off) * 110
                }px) rotateY(${off * -17}deg) scale(${off === 0 ? 1 : 0.93})`,
                opacity: far ? 0 : 1 - Math.abs(off) * 0.14,
                zIndex: 10 - Math.abs(off),
                pointerEvents: off === 0 ? 'auto' : 'none',
              }}
            >
              <button
                type="button"
                className="slide__open"
                onClick={() => onOpen(i)}
                aria-label={`Open ${item.name} photo large`}
              >
                <img
                  src={item.img}
                  alt={item.alt}
                  width={item.w}
                  height={item.h}
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                />
              </button>
              <figcaption>
                <span>{item.name}</span>
                <em>{item.note}</em>
              </figcaption>
            </figure>
          )
        })}
      </div>

      <div className="shelf__ui">
        <button type="button" onClick={() => go(-1)} disabled={active === 0} aria-label="Previous photo">
          ←
        </button>
        <p className="shelf__count" aria-live="polite">
          <span>{String(active + 1).padStart(2, '0')}</span> / {String(count).padStart(2, '0')}
        </p>
        <button
          type="button"
          onClick={() => go(1)}
          disabled={active === count - 1}
          aria-label="Next photo"
        >
          →
        </button>
      </div>
      <div className="shelf__film" role="group" aria-label="All photos">
        {shelf.map((item, i) => (
          <button
            key={item.name}
            type="button"
            className={i === active ? 'is-active' : ''}
            onClick={() => setActive(i)}
            aria-label={`Show ${item.name}`}
            aria-current={i === active}
          >
            <img
              src={item.img}
              alt={item.alt}
              width={item.w}
              height={item.h}
              loading="lazy"
              decoding="async"
            />
          </button>
        ))}
      </div>

      <p className="shelf__hint">Drag the photos. Tap one to see it large.</p>

      <button
        type="button"
        className="text-link shelf__ask"
        onClick={() =>
          onAsk(
            `Hello Aniraas Boutique! I saw the “${shelf[active].name}” photo on your site. Please send me the price and the colours you have.`,
          )
        }
      >
        Ask about this photo →
      </button>
    </div>
  )
}

export default function App() {
  const { scrollYProgress } = useScroll()
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 22, mass: 0.2 })

  const [bag, setBag] = useState<Record<string, number>>(() => readStore(BAG_KEY, {}))
  const [saved, setSaved] = useState<string[]>(() => readStore(SAVED_KEY, []))
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<FilterId>('all')
  const [savedOnly, setSavedOnly] = useState(false)
  const [openPiece, setOpenPiece] = useState<Piece | null>(null)
  const [bagOpen, setBagOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [lightbox, setLightbox] = useState<number | null>(null)
  const [toast, setToast] = useState<{ id: number; msg: string; undo?: () => void } | null>(null)
  const [showTop, setShowTop] = useState(false)
  const [order, setOrder] = useState<OrderInfo>(() => readStore(ORDER_KEY, emptyOrder))
  const [recent, setRecent] = useState<string[]>(() => readStore(RECENT_KEY, []))
  const [recentSearches, setRecentSearches] = useState<string[]>(() => readStore(SEARCH_KEY, []))
  const [size, setSize] = useState<string>(() => readStore(SIZE_KEY, 'normal'))
  const [faqQuery, setFaqQuery] = useState('')
  const [occasion, setOccasion] = useState<string>(occasions[0].id)
  const [active, setActive] = useState('')
  const [installEvt, setInstallEvt] = useState<InstallEvent | null>(null)
  const [compare, setCompare] = useState<string[]>(() => readStore(COMPARE_KEY, []))
  const [compareOpen, setCompareOpen] = useState(false)
  const [noteOff, setNoteOff] = useState<boolean>(() => readStore(NOTE_KEY, false))
  const [noteIndex, setNoteIndex] = useState(0)
  const [pastTop, setPastTop] = useState(false)
  const [suggest, setSuggest] = useState(false)
  const [shortcutsOpen, setShortcutsOpen] = useState(false)
  const [faqAll, setFaqAll] = useState<boolean | null>(null)
  const [faqKey, setFaqKey] = useState(0)
  const [fab, setFab] = useState('any')
  const [zoom, setZoom] = useState(1)
  const [sort, setSort] = useState<'default' | 'name' | 'type'>('default')
  const [colours, setColours] = useState<string[]>([])
  const [intro, setIntro] = useState(() => {
    try {
      return !window.sessionStorage.getItem('aniraas-intro-v1')
    } catch {
      return false
    }
  })
  const searchRef = useRef<HTMLInputElement>(null)

  useEffect(() => writeStore(BAG_KEY, bag), [bag])
  useEffect(() => writeStore(COMPARE_KEY, compare), [compare])
  useEffect(() => writeStore(NOTE_KEY, noteOff), [noteOff])
  useEffect(() => writeStore(SAVED_KEY, saved), [saved])
  useEffect(() => writeStore(ORDER_KEY, order), [order])
  useEffect(() => writeStore(RECENT_KEY, recent), [recent])
  useEffect(() => writeStore(SEARCH_KEY, recentSearches), [recentSearches])

  useEffect(() => {
    document.documentElement.dataset.size = size
    writeStore(SIZE_KEY, size)
  }, [size])

  /** A short brand veil on the first visit only. */
  useEffect(() => {
    if (!intro) return
    const timer = window.setTimeout(() => {
      setIntro(false)
      try {
        window.sessionStorage.setItem('aniraas-intro-v1', '1')
      } catch {
        /* storage can be blocked */
      }
    }, 1200)
    return () => window.clearTimeout(timer)
  }, [intro])

  /** Turn the top note over now and then. */
  useEffect(() => {
    if (noteOff) return
    const timer = window.setInterval(() => setNoteIndex((i) => (i + 1) % notes.length), 7000)
    return () => window.clearInterval(timer)
  }, [noteOff])

  useEffect(() => {
    const onScroll = () => setPastTop(window.scrollY > 80)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  /** Start each photo at full size. */
  useEffect(() => {
    setZoom(1)
  }, [lightbox])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), toast.undo ? 6000 : 2800)
    return () => window.clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    const locked =
      Boolean(openPiece) || bagOpen || lightbox !== null || compareOpen || shortcutsOpen
    document.body.style.overflow = locked ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [openPiece, bagOpen, lightbox, compareOpen, shortcutsOpen])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOpenPiece(null)
      setBagOpen(false)
      setLightbox(null)
      setCompareOpen(false)
      setShortcutsOpen(false)
      setSuggest(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  /** Arrow keys move a large photo. */
  useEffect(() => {
    if (lightbox === null) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') setLightbox((i) => ((i ?? 0) + 1) % shelf.length)
      if (event.key === 'ArrowLeft') setLightbox((i) => ((i ?? 0) + shelf.length - 1) % shelf.length)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [lightbox])

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 720)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  /** Open a piece when the page is loaded from a shared link. */
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('item')
    if (!id) return
    const found = pieces.find((piece) => slugOf(piece.name) === id)
    if (found) {
      setOpenPiece(found)
      setRecent((prev) => [found.name, ...prev.filter((name) => name !== found.name)].slice(0, 4))
    }
  }, [])

  /** Load a saved list from a shared link, e.g. ?saved=premium-satin-hijab,jersey-hijab. */
  useEffect(() => {
    const raw = new URLSearchParams(window.location.search).get('saved')
    if (!raw) return
    const names = raw
      .split(',')
      .map((id) => pieces.find((piece) => slugOf(piece.name) === id.trim())?.name)
      .filter((name): name is string => Boolean(name))
    if (!names.length) return
    setSaved((prev) => Array.from(new Set([...prev, ...names])))
  }, [])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const tag = (event.target as HTMLElement | null)?.tagName
      const typing = tag === 'INPUT' || tag === 'TEXTAREA'
      if (event.key === '/' && !typing) {
        event.preventDefault()
        searchRef.current?.focus()
      }
      if (event.key === 'Escape' && !typing) setQuery('')
      if (event.key === '?' && !typing) {
        event.preventDefault()
        setShortcutsOpen(true)
      }
      if (event.key === 'b' && !typing && !event.metaKey && !event.ctrlKey) {
        setBagOpen(true)
      }
      if (event.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  /** Mark the nav link of the section on the screen. */
  useEffect(() => {
    const sections = navLinks
      .map((link) => document.getElementById(link.id))
      .filter((el): el is HTMLElement => Boolean(el))
    if (!sections.length) return
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActive(entry.target.id)
        })
      },
      { rootMargin: '-40% 0px -55% 0px' },
    )
    sections.forEach((section) => observer.observe(section))
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault()
      setInstallEvt(event as InstallEvent)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    return () => window.removeEventListener('beforeinstallprompt', onPrompt)
  }, [])

  const notify = (msg: string, undo?: () => void) => setToast({ id: Date.now(), msg, undo })

  const copyText = async (text: string, ok: string, fail: string) => {
    try {
      await navigator.clipboard.writeText(text)
      notify(ok)
      return true
    } catch {
      notify(fail)
      return false
    }
  }

  /** Put a message on the clipboard, then open the chat. */
  const askAbout = async (text: string) => {
    await copyText(text, 'Message copied. Paste it in the chat.', 'Open the chat and type your question.')
    window.open(WHATSAPP, '_blank', 'noopener,noreferrer')
  }

  const remember = (name: string) =>
    setRecent((prev) => [name, ...prev.filter((item) => item !== name)].slice(0, 4))

  const showPiece = (piece: Piece) => {
    setOpenPiece(piece)
    setLightbox(null)
    remember(piece.name)
  }

  const openLightboxFor = (piece: Piece) => {
    const index = shelf.findIndex((item) => item.img === piece.img)
    if (index < 0) return
    setOpenPiece(null)
    setLightbox(index)
  }

  const copyLink = (piece: Piece) => {
    const url = `${window.location.origin}${window.location.pathname}?item=${slugOf(piece.name)}`
    void copyText(url, 'Link copied. Send it to a friend.', 'Copy the address from the browser bar.')
  }

  const sharePiece = async (piece: Piece) => {
    const url = `${window.location.origin}${window.location.pathname}?item=${slugOf(piece.name)}`
    if (navigator.share) {
      try {
        await navigator.share({ title: piece.name, text: `${piece.name} · ${piece.line}`, url })
      } catch {
        /* the user closed the share sheet */
      }
      return
    }
    void copyText(url, 'Link copied. Send it to a friend.', 'Copy the address from the browser bar.')
  }

  const copyDetails = (piece: Piece) =>
    void copyText(
      [
        piece.name,
        piece.line,
        piece.detail,
        '',
        'From Aniraas Boutique, Lusaka. Ask us for the price and the colours.',
      ].join('\n'),
      'Details copied. Paste them where you like.',
      'Copy did not work. Open the chat and ask us.',
    )

  const recordSearch = (word: string) => {
    const clean = word.trim()
    if (clean.length < 2) return
    setRecentSearches((prev) =>
      [clean, ...prev.filter((item) => item.toLowerCase() !== clean.toLowerCase())].slice(0, 4),
    )
  }

  const runSearch = (word: string) => {
    setQuery(word)
    setSavedOnly(false)
    recordSearch(word)
  }

  const cycleSize = () =>
    setSize((prev) => (prev === 'normal' ? 'large' : prev === 'large' ? 'larger' : 'normal'))

  const install = async () => {
    if (!installEvt) return
    await installEvt.prompt()
    setInstallEvt(null)
  }

  const addToBag = (piece: Piece, qty = 1) => {
    setBag((prev) => ({
      ...prev,
      [piece.name]: Math.min(20, (prev[piece.name] ?? 0) + qty),
    }))
    notify(`${piece.name} added to your bag`)
  }

  const changeQty = (name: string, qty: number) => {
    const before = bag[name] ?? 0
    setBag((prev) => {
      const next = { ...prev }
      if (qty <= 0) delete next[name]
      else next[name] = Math.min(20, qty)
      return next
    })
    if (qty <= 0 && before > 0) {
      notify(`${name} removed from the bag.`, () => {
        setBag((prev) => ({ ...prev, [name]: before }))
        notify(`${name} is back in the bag.`)
      })
    }
  }

  const toggleSave = (piece: Piece) => {
    const on = saved.includes(piece.name)
    const before = saved
    setSaved((prev) => (on ? prev.filter((n) => n !== piece.name) : [...prev, piece.name]))
    if (on) {
      notify(`${piece.name} removed from saved`, () => {
        setSaved(before)
        notify(`${piece.name} saved again.`)
      })
    } else {
      notify(`${piece.name} saved for later`, () => {
        setSaved(before)
        notify(`${piece.name} removed from saved.`)
      })
    }
  }

  const bagCount = useMemo(() => Object.values(bag).reduce((sum, n) => sum + n, 0), [bag])

  const bagRows = useMemo(
    () =>
      pieces
        .filter((piece) => bag[piece.name])
        .map((piece) => ({ piece, qty: bag[piece.name] })),
    [bag],
  )

  const shownFaqs = useMemo(() => {
    const q = faqQuery.trim().toLowerCase()
    if (!q) return faqs
    return faqs.filter((item) => `${item.q} ${item.a}`.toLowerCase().includes(q))
  }, [faqQuery])

  const recentPieces = useMemo(
    () =>
      recent
        .map((name) => pieces.find((piece) => piece.name === name))
        .filter((piece): piece is Piece => Boolean(piece)),
    [recent],
  )

  const currentOccasion = occasions.find((item) => item.id === occasion) ?? occasions[0]
  const fabric = fabrics.find((item) => item.id === fab) ?? fabrics[0]
  const picks = fab === 'any' ? currentOccasion.picks : fabricPicks[fab] ?? currentOccasion.picks

  /** One short code, so the chat and the printed list are easy to match. */
  const refCode = useMemo(
    () => readStore<string>(REF_KEY, '') || `ANR-${Math.floor(1000 + Math.random() * 9000)}`,
    [],
  )
  useEffect(() => writeStore(REF_KEY, refCode), [refCode])

  const comparePieces = useMemo(
    () =>
      compare
        .map((name) => pieces.find((piece) => piece.name === name))
        .filter((piece): piece is Piece => Boolean(piece)),
    [compare],
  )

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return []
    return pieces
      .filter((piece) => `${piece.name} ${piece.line} ${piece.tag}`.toLowerCase().includes(q))
      .slice(0, 4)
  }, [query])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    const order: Record<Kind, number> = { hijab: 0, print: 1, pins: 2 }
    return pieces
      .filter((piece) => {
        if (filter !== 'all' && piece.kind !== filter) return false
        if (savedOnly && !saved.includes(piece.name)) return false
        if (!q) return true
        return `${piece.name} ${piece.line} ${piece.note} ${piece.tag}`.toLowerCase().includes(q)
      })
      .sort((a, b) => {
        if (sort === 'name') return a.name.localeCompare(b.name)
        if (sort === 'type') return order[a.kind] - order[b.kind] || a.n.localeCompare(b.n)
        return 0
      })
  }, [filter, query, savedOnly, saved, sort])


  const orderMessage = () => {
    const askNames = bagRows
      .filter(({ piece }) => piece.price === 'Ask price')
      .map(({ piece }) => piece.name)
    const lines = bagRows.map(
      ({ piece, qty }) =>
        `• ${qty} × ${piece.name}${piece.price === 'Ask price' ? ' (Ask price)' : ''}`,
    )
    const details = [
      order.name.trim() ? `Name: ${order.name.trim()}` : '',
      order.phone.trim() ? `Phone: ${order.phone.trim()}` : '',
      order.area.trim() ? `Area: ${order.area.trim()}` : '',
      order.note.trim() ? `Note: ${order.note.trim()}` : '',
    ].filter(Boolean)
    return [
      'Hello Aniraas Boutique!',
      `Order ref: ${refCode}`,
      'I would like to order:',
      ...lines,
      ...(details.length ? ['', ...details] : []),
      '',
      'Please send me the colours you have and the delivery fee to my area.',
      ...(askNames.length
        ? [`Please also send me the price for: ${askNames.join(', ')} (the page shows “Ask price”).`]
        : []),
    ].join('\n')
  }

  const sendOrder = async () => {
    await copyText(
      orderMessage(),
      'Order copied. Paste it in the WhatsApp chat.',
      'Open the chat and tell us your order.',
    )
    window.open(WHATSAPP, '_blank', 'noopener,noreferrer')
  }

  /** Open the WhatsApp group. If the bag has pieces, copy the order first. */
  const orderOnWhatsApp = (event: ReactMouseEvent<HTMLAnchorElement>) => {
    if (bagCount === 0) return
    event.preventDefault()
    void sendOrder()
  }

  const copyList = () =>
    void copyText(
      orderMessage(),
      'List copied. Paste it in the chat.',
      'Copy did not work. Tell us your list in the chat.',
    )

  const printList = () => window.print()

  const toggleCompare = (piece: Piece) => {
    if (compare.includes(piece.name)) {
      setCompare(compare.filter((name) => name !== piece.name))
      notify(`${piece.name} removed from compare`)
      return
    }
    if (compare.length >= 2) {
      setCompare([compare[1], piece.name])
      notify(`${piece.name} replaces ${compare[0]} in compare`)
      return
    }
    setCompare([...compare, piece.name])
    notify(`${piece.name} added to compare (${compare.length + 1} of 2)`)
  }

  const sendCompare = async () => {
    if (!comparePieces.length) return
    await copyText(
      [
        'Hello Aniraas Boutique!',
        `Order ref: ${refCode}`,
        'I am looking at these pieces:',
        ...comparePieces.map((piece) => `• ${piece.name} (${piece.line})`),
        '',
        'Please tell me the price, the delivery fee and the colours you have.',
      ].join('\n'),
      'Message copied. Paste it in the chat.',
      'Open the chat and tell us about these pieces.',
    )
    window.open(WHATSAPP, '_blank', 'noopener,noreferrer')
  }

  const addCompare = () => {
    setBag((prev) => {
      const next = { ...prev }
      comparePieces.forEach((piece) => {
        next[piece.name] = Math.min(20, (next[piece.name] ?? 0) + 1)
      })
      return next
    })
    setCompareOpen(false)
    setBagOpen(true)
  }

  const sendSaved = async () => {
    const list = pieces.filter((piece) => saved.includes(piece.name))
    if (!list.length) return
    await copyText(
      [
        'Hello Aniraas Boutique!',
        'I saved these pieces on your page:',
        ...list.map((piece) => `• ${piece.name}`),
        '',
        'Please send me the price and the colours you have.',
      ].join('\n'),
      'Saved list copied. Paste it in the chat.',
      'Open the chat and tell us which pieces you like.',
    )
    window.open(WHATSAPP, '_blank', 'noopener,noreferrer')
  }

  const copySavedLink = () => {
    const ids = pieces.filter((piece) => saved.includes(piece.name)).map((piece) => slugOf(piece.name))
    const url = `${window.location.origin}${window.location.pathname}?saved=${ids.join(',')}`
    void copyText(url, 'Link copied. It opens your saved pieces.', 'Copy the address from the browser bar.')
  }

  const toggleColour = (name: string) => {
    setColours((prev) =>
      prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name].slice(-4),
    )
  }

  const askColours = async () => {
    if (!colours.length) return
    await copyText(
      [
        'Hello Aniraas Boutique!',
        `I like these colours: ${colours.join(', ')}.`,
        '',
        'Which of them are in the shop now? Please send me a photo and the price.',
      ].join('\n'),
      'Message copied. Paste it in the chat.',
      'Open the chat and tell us the colours you like.',
    )
    window.open(WHATSAPP, '_blank', 'noopener,noreferrer')
  }

  const clearBag = () => {
    const before = bag
    setBag({})
    notify('Bag cleared.', () => {
      setBag(before)
      notify('Bag restored.')
    })
  }

  const addPicks = () => {
    setBag((prev) => {
      const next = { ...prev }
      picks.forEach((name) => {
        next[name] = Math.min(20, (next[name] ?? 0) + 1)
      })
      return next
    })
    notify('Both pieces added to your bag')
    setBagOpen(true)
  }

  const sharePage = async () => {
    const url = window.location.href
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Aniraas Boutique',
          text: 'Hijabs, pins and lip care in Lusaka.',
          url,
        })
      } catch {
        /* the user closed the share sheet */
      }
      return
    }
    try {
      await navigator.clipboard.writeText(url)
      notify('Page link copied. Send it to a friend.')
    } catch {
      notify('Copy the address from your browser bar.')
    }
  }

  return (
    <div className={`page ${noteOff || pastTop ? '' : 'page--bar'}`} id="top">
      {intro && (
        <div className="intro" aria-hidden="true">
          <span className="intro__mark">A</span>
          <span className="intro__name">
            Aniraas <em>Boutique</em>
          </span>
          <span className="intro__line" />
        </div>
      )}
      <div
        className={`banner ${noteOff || pastTop ? 'is-off' : ''}`}
        role="region"
        aria-label="Shop note"
        aria-hidden={noteOff || pastTop}
      >
        <span className="banner__dot" aria-hidden="true" />
        <p key={noteIndex}>{notes[noteIndex]}</p>
        <button type="button" onClick={() => setNoteOff(true)} aria-label="Hide the shop note">
          ×
        </button>
      </div>
      <a className="skip" href="#main">
        Skip to the collection
      </a>
      <Spotlight />
      <motion.div className="progress" style={{ scaleX: progress }} aria-hidden="true" />
      <div className="glow glow--rose" aria-hidden="true" />
      <div className="glow glow--sage" aria-hidden="true" />
      <div className="grain" aria-hidden="true" />

      <Nav
        bagCount={bagCount}
        active={active}
        compareCount={compare.length}
        onOpenBag={() => setBagOpen(true)}
        onOpenCompare={() => setCompareOpen(true)}
        onOpenMenu={() => setMenuOpen(true)}
        onOrder={orderOnWhatsApp}
      />

      <nav className="rail" aria-label="Sections">
        {navLinks.map((link) => (
          <a
            key={link.id}
            href={`#${link.id}`}
            className={active === link.id ? 'is-on' : ''}
            aria-current={active === link.id ? 'true' : undefined}
          >
            <span>{link.label}</span>
            <i aria-hidden="true" />
          </a>
        ))}
      </nav>

      <main id="main" tabIndex={-1}>
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero__copy">
            <motion.p className="pill" variants={reveal} initial="hidden" animate="show" custom={0}>
              <span className="pill__dot" aria-hidden="true" />
              Lusaka, Zambia · Islamic fashion &amp; accessories
            </motion.p>

            <motion.h1
              id="hero-title"
              className="hero__title"
              variants={reveal}
              initial="hidden"
              animate="show"
              custom={1}
            >
              Wrapped in
              <br />
              <em>grace</em>.
            </motion.h1>

            <motion.p
              className="hero__text"
              variants={reveal}
              initial="hidden"
              animate="show"
              custom={2}
            >
              Chiffon, satin, jersey and cotton. Digital prints, hijab pins and lip care. Every
              piece from our shop page, in one place.
            </motion.p>

            <motion.div
              className="hero__actions"
              variants={reveal}
              initial="hidden"
              animate="show"
              custom={3}
            >
              <a className="button button--primary" href="#collection">
                See what is in stock
                <span aria-hidden="true">→</span>
              </a>
              <a
                className="button button--ghost"
                href={WHATSAPP}
                target="_blank"
                rel="noreferrer"
                onClick={orderOnWhatsApp}
              >
                Order on WhatsApp
              </a>
            </motion.div>
          </div>

          <motion.div
            className="hero__visual"
            variants={reveal}
            initial="hidden"
            animate="show"
            custom={2}
          >
            <HeroStack />
          </motion.div>

          <motion.div
            className="hero__foot glass"
            variants={reveal}
            initial="hidden"
            animate="show"
            custom={4}
          >
            <span className="hero__scroll">
              <span className="hero__scroll-line" aria-hidden="true" />
              Scroll to discover
            </span>
            <span className="hero__meta">2m chiffon · Premium satin · Jersey and cotton</span>
          </motion.div>
        </section>

        <section className="howto" aria-labelledby="howto-title">
          <motion.div
            className="howto__inner glass"
            variants={reveal}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: '-60px' }}
          >
            <p className="howto__label" id="howto-title">
              How to order
            </p>
            <ol className="howto__steps">
              {howTo.map((step, i) => (
                <li key={step}>
                  <span className="howto__n" aria-hidden="true">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </motion.div>
        </section>

        <section className="marquee" aria-hidden="true">
          <div className="marquee__track">
            {Array.from({ length: 2 }).map((_, i) => (
              <div className="marquee__row" key={i}>
                <span>2m Chiffon</span>
                <span className="marquee__sep">✦</span>
                <span>Premium Satin</span>
                <span className="marquee__sep">✦</span>
                <span>Jerseys Hijab</span>
                <span className="marquee__sep">✦</span>
                <span>Cotton Hijab</span>
                <span className="marquee__sep">✦</span>
                <span>Digital Print</span>
                <span className="marquee__sep">✦</span>
                <span>Hijab Pins</span>
                <span className="marquee__sep">✦</span>
                <span>Lip Care</span>
                <span className="marquee__sep">✦</span>
              </div>
            ))}
          </div>
        </section>

        <section className="section" id="collection" aria-labelledby="collection-title">
          <motion.div
            className="section__head"
            variants={reveal}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: '-120px' }}
          >
            <p className="eyebrow">
              <span className="eyebrow__n">01</span>The collection
            </p>
            <h2 id="collection-title">
              What we <em>sell</em>.
            </h2>
            <p className="section__text">
              This is the full list from our Instagram page. Each piece is in the shop now. Ask us
              on WhatsApp for the colours and the price.
            </p>
          </motion.div>

          <div className="toolbar">
            <div className="search-wrap">
              <label className="search">
                <span className="search__icon" aria-hidden="true">
                  ⌕
                </span>
                <input
                  ref={searchRef}
                  type="search"
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value)
                    setSuggest(true)
                  }}
                  onFocus={() => setSuggest(true)}
                  onBlur={() => window.setTimeout(() => setSuggest(false), 140)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      recordSearch(query)
                      setSuggest(false)
                    }
                  }}
                  placeholder="Search chiffon, satin, pins…"
                  aria-label="Search the collection"
                  role="combobox"
                  aria-expanded={suggest && suggestions.length > 0}
                  aria-controls="search-suggest"
                />
                {query && (
                  <button
                    type="button"
                    className="search__clear"
                    onClick={() => setQuery('')}
                    aria-label="Clear search"
                  >
                    ×
                  </button>
                )}
              </label>

              {suggest && query.trim().length > 0 && suggestions.length > 0 && (
                <div className="suggest" id="search-suggest">
                  <p className="suggest__label">Pieces</p>
                  {suggestions.map((piece) => (
                    <button
                      key={piece.name}
                      type="button"
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => {
                        setSuggest(false)
                        recordSearch(query)
                        showPiece(piece)
                      }}
                    >
                      <img
                        src={piece.img}
                        alt={piece.alt}
                        width={880}
                        height={1184}
                        loading="lazy"
                        decoding="async"
                      />
                      <span>{piece.name}</span>
                      <em>{piece.line}</em>
                    </button>
                  ))}
                  <button
                    type="button"
                    className="suggest__all"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => {
                      setSuggest(false)
                      recordSearch(query)
                    }}
                  >
                    See all results for “{query.trim()}”
                  </button>
                </div>
              )}
            </div>
            <div className="chips" role="group" aria-label="Filter by type">
              {filters.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`chip ${filter === item.id ? 'is-active' : ''}`}
                  onClick={() => setFilter(item.id)}
                  aria-pressed={filter === item.id}
                >
                  {item.label}
                  <span className="chip__n">
                    {item.id === 'all'
                      ? pieces.length
                      : pieces.filter((piece) => piece.kind === item.id).length}
                  </span>
                </button>
              ))}
              <button
                type="button"
                className={`chip chip--save ${savedOnly ? 'is-active' : ''}`}
                onClick={() => setSavedOnly((on) => !on)}
                aria-pressed={savedOnly}
              >
                ♥ Saved{saved.length ? ` · ${saved.length}` : ''}
              </button>
            </div>
            <label className="sort">
              <span>Sort</span>
              <select
                value={sort}
                onChange={(event) => setSort(event.target.value as 'default' | 'name' | 'type')}
              >
                <option value="default">Shop order</option>
                <option value="name">Name A–Z</option>
                <option value="type">By type</option>
              </select>
            </label>
          </div>

          <p className="resultline">
            <span>
              Showing {visible.length} of {pieces.length} pieces
              {query.trim() ? ` for “${query.trim()}”` : ''}
            </span>
            <span className="resultline__tools">
              {(query.trim() || filter !== 'all' || savedOnly) && (
                <button
                  type="button"
                  className="text-link resultline__clear"
                  onClick={() => {
                    setQuery('')
                    setFilter('all')
                    setSavedOnly(false)
                  }}
                >
                  Clear all filters
                </button>
              )}
              <span className="resultline__hint">Press / to search</span>
            </span>
          </p>

          {recentSearches.length > 0 && (
            <div className="recent-search">
              <span>Recent</span>
              {recentSearches.map((word) => (
                <button key={word} type="button" onClick={() => runSearch(word)}>
                  {word}
                </button>
              ))}
              <button type="button" className="text-link" onClick={() => setRecentSearches([])}>
                Clear
              </button>
            </div>
          )}

          {saved.length > 0 && (
            <div className="savedbar">
              <span>
                You saved {saved.length} {saved.length === 1 ? 'piece' : 'pieces'}.
              </span>
              <div className="savedbar__actions">
                <button type="button" className="text-link" onClick={sendSaved}>
                  Send my saved list
                </button>
                <button type="button" className="text-link" onClick={copySavedLink}>
                  Copy saved link
                </button>
                <button
                  type="button"
                  className="text-link"
                  onClick={() => {
                    setSaved([])
                    notify('Saved list cleared.')
                  }}
                >
                  Clear saved
                </button>
              </div>
            </div>
          )}

          {visible.length ? (
            <div className="cards">
              {visible.map((piece, i) => (
                <PieceCard
                  key={piece.name}
                  piece={piece}
                  index={i}
                  saved={saved.includes(piece.name)}
                  compared={compare.includes(piece.name)}
                  onSave={() => toggleSave(piece)}
                  onCompare={() => toggleCompare(piece)}
                  onOpen={() => setOpenPiece(piece)}
                  onAdd={() => addToBag(piece)}
                />
              ))}
            </div>
          ) : (
            <div className="empty glass">
              <p className="empty__title">No piece matches that.</p>
              <p className="empty__note">
                Try another word, or ask us on WhatsApp. We may have it in the shop.
              </p>
              <div className="empty__actions">
                <button
                  type="button"
                  className="button button--ghost"
                  onClick={() => {
                    setQuery('')
                    setFilter('all')
                    setSavedOnly(false)
                  }}
                >
                  Show all pieces
                </button>
                <a className="button button--primary" href={WHATSAPP} target="_blank" rel="noreferrer">
                  Ask on WhatsApp
                </a>
              </div>
              <div className="empty__chips">
                {['chiffon', 'satin', 'pins'].map((word) => (
                  <button key={word} type="button" className="chip" onClick={() => runSearch(word)}>
                    {word}
                  </button>
                ))}
              </div>
            </div>
          )}

          <motion.div
            className="feature glass"
            variants={reveal}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: '-80px' }}
          >
            <div className="feature__art">
              <img
                src="/images/lipcare.jpg"
                alt="Pucker Up lip scrub and treatment set with rose petals"
                width={880}
                height={1184}
                loading="lazy"
                decoding="async"
              />
              <span className="feature__tag">Lip care</span>
            </div>
            <div className="feature__body">
              <p className="eyebrow">Also on the page</p>
              <h3>Lip Scrub &amp; Treatment Set</h3>
              <p>
                Our lip care set. A gentle scrub and a treatment balm, packed together. It is the
                one item on our page with a set price.
              </p>
              <span className="feature__price">K125</span>
              <div className="feature__actions">
                <a className="button button--primary" href={WHATSAPP} target="_blank" rel="noreferrer">
                  Order the set
                  <span aria-hidden="true">→</span>
                </a>
              </div>
            </div>
          </motion.div>

          <motion.div
            className="choose glass"
            variants={reveal}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: '-80px' }}
          >
            <div className="choose__head">
              <p className="eyebrow">Help me choose</p>
              <h3>What is the piece for?</h3>
              <p>Pick one. We show two pieces that fit.</p>
            </div>
            <div className="choose__tabs" role="group" aria-label="Pick an occasion">
              {occasions.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`chip ${occasion === item.id ? 'is-active' : ''}`}
                  onClick={() => setOccasion(item.id)}
                  aria-pressed={occasion === item.id}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="choose__step">
              <p className="choose__label">Step 2 · Pick a fabric feel</p>
              <div className="choose__tabs" role="group" aria-label="Pick a fabric">
                {fabrics.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`chip ${fab === item.id ? 'is-active' : ''}`}
                    onClick={() => setFab(item.id)}
                    aria-pressed={fab === item.id}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="choose__body">
              <p className="choose__note">
                {fab === 'any' ? currentOccasion.note : `${currentOccasion.note} ${fabric.note}`}
              </p>
              <div className="choose__picks">
                {picks.map((name) => {
                  const piece = pieces.find((item) => item.name === name)
                  if (!piece) return null
                  return (
                    <button
                      key={name}
                      type="button"
                      className="pick"
                      onClick={() => showPiece(piece)}
                    >
                      <img
                        src={piece.img}
                        alt={piece.alt}
                        width={880}
                        height={1184}
                        loading="lazy"
                        decoding="async"
                      />
                      <span>{piece.name}</span>
                    </button>
                  )
                })}
              </div>
              <button type="button" className="button button--primary" onClick={addPicks}>
                Add both to the bag
              </button>
            </div>
          </motion.div>

          <p className="collection__more">
            Everything in the photos is in stock. See the “In stock” highlight on Instagram, or ask
            us for the full colour card. Prices are in Zambian kwacha (K).
          </p>
        </section>

        <section className="section lookbook" id="lookbook" aria-labelledby="lookbook-title">
          <motion.div
            className="section__head"
            variants={reveal}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: '-120px' }}
          >
            <p className="eyebrow">
              <span className="eyebrow__n">02</span>The lookbook
            </p>
            <h2 id="lookbook-title">
              Swipe the <em>shelf</em>.
            </h2>
            <p className="section__text">
              Seven photos from the shop. Drag them, or use the arrows, to move through the rail.
            </p>
          </motion.div>

          <Shelf onOpen={(index) => setLightbox(index)} onAsk={askAbout} />

          <motion.div
            className="highlights"
            variants={reveal}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: '-80px' }}
          >
            <p className="highlights__title">All our Instagram highlights</p>
            <ul>
              {highlights.map((item) => (
                <li key={item}>
                  <a href={INSTAGRAM} target="_blank" rel="noreferrer">
                    {item}
                  </a>
                </li>
              ))}
            </ul>
          </motion.div>
        </section>

        {recentPieces.length > 0 && (
          <section className="recent" aria-label="Recently viewed">
            <div className="recent__head">
              <p className="eyebrow">Recently viewed</p>
              <button type="button" className="text-link" onClick={() => setRecent([])}>
                Clear
              </button>
            </div>
            <div className="recent__row">
              {recentPieces.map((piece) => (
                <button
                  key={piece.name}
                  type="button"
                  className="recent__item"
                  onClick={() => showPiece(piece)}
                >
                  <img
                    src={piece.img}
                    alt={piece.alt}
                    width={880}
                    height={1184}
                    loading="lazy"
                    decoding="async"
                  />
                  <span>{piece.name}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        <section className="promise-band" aria-label="Ordering and reviews">
          <motion.div
            className="promise glass"
            variants={reveal}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: '-80px' }}
          >
            {promises.map((item) => (
              <div className="promise__item" key={item.n}>
                <span className="promise__n">{item.n}</span>
                <span className="promise__title">{item.title}</span>
                <span className="promise__note">{item.note}</span>
              </div>
            ))}
          </motion.div>
        </section>

        <section className="section faq" id="faq" aria-labelledby="faq-title">
          <motion.div
            className="section__head"
            variants={reveal}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: '-120px' }}
          >
            <p className="eyebrow">
              <span className="eyebrow__n">03</span>Questions
            </p>
            <h2 id="faq-title">
              Before you <em>order</em>.
            </h2>
            <p className="section__text">
              These are the questions we get most. If your question is not here, send it to us on
              WhatsApp.
            </p>
          </motion.div>

          <div className="faq__tools">
            <label className="search search--faq">
              <span className="search__icon" aria-hidden="true">
                ⌕
              </span>
              <input
                type="search"
                value={faqQuery}
                onChange={(event) => setFaqQuery(event.target.value)}
                placeholder="Search the questions…"
                aria-label="Search the questions"
              />
              {faqQuery && (
                <button
                  type="button"
                  className="search__clear"
                  onClick={() => setFaqQuery('')}
                  aria-label="Clear question search"
                >
                  ×
                </button>
              )}
            </label>
            <div className="faq__bulk">
              <button
                type="button"
                className="text-link"
                onClick={() => {
                  setFaqAll(true)
                  setFaqKey((k) => k + 1)
                }}
              >
                Open all
              </button>
              <button
                type="button"
                className="text-link"
                onClick={() => {
                  setFaqAll(false)
                  setFaqKey((k) => k + 1)
                }}
              >
                Close all
              </button>
            </div>
          </div>

          <div className="faq__list">
            {shownFaqs.map((item) => (
              <details
                className="faq__item"
                key={`${item.q}-${faqKey}`}
                open={faqAll === true || undefined}
              >
                <summary>
                  <span>{item.q}</span>
                  <span className="faq__sign" aria-hidden="true">
                    +
                  </span>
                </summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>

          {!shownFaqs.length && (
            <p className="faq__none">
              No answer here. Send your question to us on WhatsApp and we will help.
            </p>
          )}

          <div className="care">
            <div className="care__head">
              <p className="eyebrow">Care</p>
              <h3>How to keep it soft</h3>
              <p>General care for these fabrics. The label on your piece is the final word.</p>
            </div>
            <div className="care__list">
              {care.map((item) => (
                <details
                  className="faq__item"
                  key={`${item.fabric}-${faqKey}`}
                  open={faqAll === true || undefined}
                >
                  <summary>
                    <span>{item.fabric}</span>
                    <span className="faq__sign" aria-hidden="true">
                      +
                    </span>
                  </summary>
                  <p>{item.body}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="section story" id="story" aria-labelledby="story-title">
          <motion.div
            className="story__figures"
            variants={reveal}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: '-120px' }}
          >
            <figure className="story__figure glass">
              <img
                src="/images/store.jpg"
                alt="Pale oak shelves with folded hijabs in blush, cream and sage"
                width={900}
                height={669}
                loading="lazy"
                decoding="async"
              />
              <figcaption>The boutique · Lusaka</figcaption>
            </figure>
            <figure className="story__small glass">
              <img
                src="/images/cotton.jpg"
                alt="Folded sand beige cotton hijab on a pale travertine surface"
                width={880}
                height={1184}
                loading="lazy"
                decoding="async"
              />
              <figcaption>Cotton hijab</figcaption>
            </figure>
          </motion.div>

          <motion.div
            className="story__copy"
            variants={reveal}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: '-120px' }}
            custom={1}
          >
            <p className="eyebrow">
              <span className="eyebrow__n">04</span>Our story
            </p>
            <h2 id="story-title">
              A small shop in Lusaka, with a <em>soft</em> heart.
            </h2>
            <blockquote className="story__quote">
              “Bringing you the best, come shop with us.” #Islamic fashion and accessories.
            </blockquote>
            <p className="section__text">
              That is the line from our Instagram page. We sell hijabs, pins and lip care, and we
              send orders across Zambia. Send us a message and we will help you choose.
            </p>
            <ul className="story__stats">
              {stats.map((stat) => (
                <li key={stat.label}>
                  <span className="story__value">{stat.value}</span>
                  <span className="story__label">{stat.label}</span>
                </li>
              ))}
            </ul>
            <div className="palette">
              <p className="eyebrow">The palette</p>
              <p className="palette__note">
                The colours we work with. Tap the ones you like, then ask us what is in the shop.
              </p>
              <ul>
                {palette.map((colour) => (
                  <li key={colour.name}>
                    <button
                      type="button"
                      className={`swatch ${colours.includes(colour.name) ? 'is-on' : ''}`}
                      onClick={() => toggleColour(colour.name)}
                      aria-pressed={colours.includes(colour.name)}
                      aria-label={`${colour.name}${colours.includes(colour.name) ? ', chosen' : ''}`}
                    >
                      <span style={{ background: colour.hex }} aria-hidden="true" />
                      <em>{colour.name}</em>
                    </button>
                  </li>
                ))}
              </ul>
              {colours.length > 0 && (
                <div className="colourbar">
                  <span>You chose {colours.join(', ')}.</span>
                  <div className="colourbar__actions">
                    <button type="button" className="button button--primary" onClick={askColours}>
                      Ask about these colours
                      <span aria-hidden="true">→</span>
                    </button>
                    <button type="button" className="text-link" onClick={() => setColours([])}>
                      Clear
                    </button>
                  </div>
                </div>
              )}
            </div>
            <a className="button button--ghost" href={WHATSAPP} target="_blank" rel="noreferrer">
              Say hello on WhatsApp
            </a>
          </motion.div>
        </section>

        <section className="section" id="contact" aria-labelledby="contact-title">
          <motion.div
            className="cta glass"
            variants={reveal}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: '-100px' }}
          >
            <div className="cta__halo" aria-hidden="true" />
            <p className="eyebrow">
              <span className="eyebrow__n">05</span>Orders &amp; delivery
            </p>
            <h2 id="contact-title">
              Let’s find your
              <br />
              <em>shade</em>.
            </h2>
            <p className="section__text">
              Send us a message on WhatsApp. Tell us the colour and fabric you like, and we will
              help you choose. Ask us for the delivery fee to your area.
            </p>
            <div className="cta__actions">
              <a className="button button--primary" href={WHATSAPP} target="_blank" rel="noreferrer">
                Join the WhatsApp group
                <span aria-hidden="true">→</span>
              </a>
              <a className="button button--ghost" href={INSTAGRAM} target="_blank" rel="noreferrer">
                Instagram @aniraas_boutique
              </a>
            </div>
            <span className="cta__meta">Lusaka, Zambia · Delivery</span>
          </motion.div>
        </section>
      </main>

      <footer className="footer">
        <div className="footer__top">
          <div className="footer__id">
            <span className="footer__brand">Aniraas Boutique</span>
            <p>Hijabs, pins and lip care. Lusaka, Zambia.</p>
            <span className="footer__seal">
              <span aria-hidden="true">A</span>
              Islamic fashion &amp; accessories
            </span>
          </div>

          <div className="footer__col">
            <span className="footer__title">Shop</span>
            <a href="#collection">The collection</a>
            <a href="#lookbook">Lookbook</a>
            <a href="#faq">Questions</a>
            <a href="#story">Our story</a>
          </div>

          <div className="footer__col">
            <span className="footer__title">Reach us</span>
            <a href={INSTAGRAM} target="_blank" rel="noreferrer">
              Instagram
            </a>
            <a href={WHATSAPP} target="_blank" rel="noreferrer">
              WhatsApp group
            </a>
            <button type="button" onClick={sharePage}>
              Share this page
            </button>
          </div>

          <div className="footer__col">
            <span className="footer__title">This page</span>
            <button type="button" onClick={() => setShortcutsOpen(true)}>
              Shortcuts
            </button>
            <button type="button" onClick={cycleSize}>
              Text size: {size === 'normal' ? 'Normal' : size === 'large' ? 'Large' : 'Larger'}
            </button>
            {installEvt && (
              <button type="button" onClick={install}>
                Add to home screen
              </button>
            )}
            <a href="#top">Back to top</a>
          </div>
        </div>

        <div className="footer__base">
          <span>© 2026 Aniraas Boutique · Lusaka, Zambia</span>
          <span className="footer__base-note">Prices in Zambian kwacha (K)</span>
        </div>
      </footer>

      <button
        type="button"
        className={`totop ${showTop ? 'is-on' : ''}`}
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        aria-label="Back to top"
        tabIndex={showTop ? 0 : -1}
      >
        ↑
      </button>

      <div className="stickybar" aria-label="Quick actions">
        <button
          type="button"
          className="stickybar__bag"
          onClick={() => setBagOpen(true)}
          aria-label={`Open bag, ${bagCount} items`}
        >
          Bag
          <span>{bagCount}</span>
        </button>
        <a
          className="stickybar__wa"
          href={WHATSAPP}
          target="_blank"
          rel="noreferrer"
          onClick={orderOnWhatsApp}
        >
          Order on WhatsApp
        </a>
      </div>

      {menuOpen && (
        <>
          <div className="scrim" onClick={() => setMenuOpen(false)} />
          <aside
            className="sheet menu-sheet glass"
            role="dialog"
            aria-modal="true"
            aria-labelledby="menu-title"
          >
            <header className="sheet__head">
              <div>
                <p className="eyebrow">On this page</p>
                <h3 id="menu-title">Where to go</h3>
              </div>
              <button
                type="button"
                className="sheet__close"
                onClick={() => setMenuOpen(false)}
                aria-label="Close menu"
                autoFocus
              >
                ×
              </button>
            </header>

            <nav className="menu-list" aria-label="Page sections">
              {navLinks.map((link) => (
                <a
                  key={link.id}
                  href={`#${link.id}`}
                  className={active === link.id ? 'is-active' : ''}
                  onClick={() => setMenuOpen(false)}
                >
                  <span>{link.label}</span>
                  <span aria-hidden="true">→</span>
                </a>
              ))}
            </nav>

            <div className="menu-list menu-list--small">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false)
                  setBagOpen(true)
                }}
              >
                <span>The bag</span>
                <span aria-hidden="true">{bagCount}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false)
                  setCompareOpen(true)
                }}
              >
                <span>Compare pieces</span>
                <span aria-hidden="true">{compare.length}/2</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false)
                  setShortcutsOpen(true)
                }}
              >
                <span>Keyboard shortcuts</span>
                <span aria-hidden="true">?</span>
              </button>
            </div>

            <p className="menu-note">
              Prices are in Zambian kwacha (K). Ask us for a price on any piece.
            </p>
          </aside>
        </>
      )}

      {bagOpen && (
        <>
          <div className="scrim" onClick={() => setBagOpen(false)} />
          <aside className="sheet glass" role="dialog" aria-modal="true" aria-labelledby="bag-title">
            <header className="sheet__head">
              <div>
                <p className="eyebrow">Your order list</p>
                <h3 id="bag-title">
                  The bag <span>{bagCount}</span>
                </h3>
                <p className="sheet__ref">Order ref {refCode}</p>
              </div>
              <button
                type="button"
                className="sheet__close"
                onClick={() => setBagOpen(false)}
                aria-label="Close bag"
                autoFocus
              >
                ×
              </button>
            </header>

            {bagRows.length ? (
              <>
                <ul className="sheet__list">
                  {bagRows.map(({ piece, qty }) => (
                    <li className="sheet__row" key={piece.name}>
                      <img
                        src={piece.img}
                        alt={piece.alt}
                        width={880}
                        height={1184}
                        loading="lazy"
                        decoding="async"
                      />
                      <div className="sheet__info">
                        <span className="sheet__name">{piece.name}</span>
                        <span className="sheet__line">{piece.line}</span>
                        <div className="qty">
                          <button
                            type="button"
                            onClick={() => changeQty(piece.name, qty - 1)}
                            aria-label={`One less ${piece.name}`}
                          >
                            −
                          </button>
                          <span aria-label={`${qty} in the bag`}>{qty}</span>
                          <button
                            type="button"
                            onClick={() => changeQty(piece.name, qty + 1)}
                            aria-label={`One more ${piece.name}`}
                          >
                            +
                          </button>
                        </div>
                      </div>
                      <div className="sheet__side">
                        <span className="sheet__price">Ask price</span>
                        <button
                          type="button"
                          className="sheet__remove"
                          onClick={() => changeQty(piece.name, 0)}
                        >
                          Remove
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>

                <details className="orderform">
                  <summary className="orderform__title">
                    Delivery details <span>Optional</span>
                  </summary>
                  <div className="orderform__grid">
                    <label className="field">
                      <span>Name</span>
                      <input
                        value={order.name}
                        onChange={(event) => setOrder({ ...order, name: event.target.value })}
                        autoComplete="name"
                      />
                    </label>
                    <label className="field">
                      <span>Phone</span>
                      <input
                        value={order.phone}
                        onChange={(event) => setOrder({ ...order, phone: event.target.value })}
                        inputMode="tel"
                        autoComplete="tel"
                      />
                    </label>
                    <label className="field field--wide">
                      <span>Your area or town</span>
                      <input
                        value={order.area}
                        onChange={(event) => setOrder({ ...order, area: event.target.value })}
                        placeholder="e.g. Kabulonga, Lusaka"
                      />
                    </label>
                    <label className="field field--wide">
                      <span>Note</span>
                      <textarea
                        rows={2}
                        value={order.note}
                        onChange={(event) => setOrder({ ...order, note: event.target.value })}
                        placeholder="Colour, gift note, or a time to call"
                      />
                    </label>
                  </div>
                  <p className="orderform__hint">
                    We put these details in your order message. Nothing is sent until you open
                    WhatsApp.
                  </p>
                </details>

                <div className="sheet__foot">
                  <p className="sheet__note">
                    We do not show prices here yet. The shop sends the price of each piece and the
                    delivery fee in the chat.
                  </p>
                  <button type="button" className="button button--primary sheet__send" onClick={sendOrder}>
                    Send this list on WhatsApp
                    <span aria-hidden="true">→</span>
                  </button>
                  <div className="sheet__list-actions">
                    <button type="button" className="text-link" onClick={copyList}>
                      Copy list
                    </button>
                    <button type="button" className="text-link" onClick={printList}>
                      Print list
                    </button>
                  </div>
                  <div className="sheet__foot-row">
                    <button type="button" className="text-link" onClick={() => setBagOpen(false)}>
                      Keep looking
                    </button>
                    <button type="button" className="text-link" onClick={clearBag}>
                      Clear the bag
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="sheet__empty">
                <p className="sheet__empty-title">Your bag is empty.</p>
                <p className="sheet__note">
                  Add a piece from the collection. We will keep it here for you, even if you close
                  the page.
                </p>
                <button
                  type="button"
                  className="button button--primary"
                  onClick={() => setBagOpen(false)}
                >
                  Browse the collection
                </button>
                {saved.length > 0 && (
                  <button
                    type="button"
                    className="text-link sheet__empty-link"
                    onClick={() => {
                      setBagOpen(false)
                      setSavedOnly(true)
                      document.getElementById('collection')?.scrollIntoView({ behavior: 'smooth' })
                    }}
                  >
                    See your {saved.length} saved {saved.length === 1 ? 'piece' : 'pieces'}
                  </button>
                )}
              </div>
            )}
          </aside>
        </>
      )}

      {openPiece && (
        <>
          <div className="scrim" onClick={() => setOpenPiece(null)} />
          <section
            className="quick glass"
            role="dialog"
            aria-modal="true"
            aria-labelledby="quick-title"
          >
            <button
              type="button"
              className="sheet__close quick__close"
              onClick={() => setOpenPiece(null)}
              aria-label="Close details"
              autoFocus
            >
              ×
            </button>
            <div className="quick__art">
              {shelf.some((item) => item.img === openPiece.img) ? (
                <button
                  type="button"
                  className="quick__zoom"
                  onClick={() => openLightboxFor(openPiece)}
                  aria-label={`See the ${openPiece.name} photo large`}
                >
                  <img
                    src={openPiece.img}
                    alt={openPiece.alt}
                    width={880}
                    height={1184}
                  />
                </button>
              ) : (
                <img src={openPiece.img} alt={openPiece.alt} width={880} height={1184} />
              )}
              <span className="card__tag">{openPiece.tag}</span>
            </div>
            <div className="quick__body">
              <p className="eyebrow">{openPiece.line}</p>
              <h3 id="quick-title">{openPiece.name}</h3>
              <p className="quick__text">{openPiece.detail}</p>
              <div className="quick__price">
                <span>{openPiece.price}</span>
                <em>Prices are in Zambian kwacha (K)</em>
              </div>
              <div className="quick__actions">
                <button
                  type="button"
                  className="button button--primary"
                  onClick={() => {
                    addToBag(openPiece)
                    setOpenPiece(null)
                    setBagOpen(true)
                  }}
                >
                  Add to bag
                  <span aria-hidden="true">→</span>
                </button>
                <button
                  type="button"
                  className="button button--ghost"
                  onClick={() => toggleSave(openPiece)}
                  aria-pressed={saved.includes(openPiece.name)}
                >
                  {saved.includes(openPiece.name) ? '♥ Saved' : '♡ Save for later'}
                </button>
              </div>
              <a className="quick__ask" href={WHATSAPP} target="_blank" rel="noreferrer">
                Ask about this piece on WhatsApp <span aria-hidden="true">→</span>
              </a>
              <div className="quick__links">
                <button type="button" className="text-link" onClick={() => copyLink(openPiece)}>
                  Copy link
                </button>
                <button type="button" className="text-link" onClick={() => sharePiece(openPiece)}>
                  Share
                </button>
                <button type="button" className="text-link" onClick={() => copyDetails(openPiece)}>
                  Copy details
                </button>
                <button
                  type="button"
                  className="text-link"
                  onClick={() =>
                    askAbout(
                      `Hello Aniraas Boutique! Do you have the ${openPiece.name} in other colours? Please send me a photo and the price.`,
                    )
                  }
                >
                  Ask about colours
                </button>
              </div>
            </div>
          </section>
        </>
      )}

      {lightbox !== null && (
        <div className="lightbox" role="dialog" aria-modal="true" aria-label={shelf[lightbox].name}>
          <button
            type="button"
            className="lightbox__close"
            onClick={() => setLightbox(null)}
            aria-label="Close photo"
          >
            ×
          </button>
          <button
            type="button"
            className="lightbox__nav lightbox__nav--prev"
            onClick={() => {
              setZoom(1)
              setLightbox((i) => ((i ?? 0) + shelf.length - 1) % shelf.length)
            }}
            aria-label="Previous photo"
          >
            ←
          </button>
          <figure className="lightbox__figure">
            <div className={`lightbox__stage ${zoom > 1 ? 'is-zoom' : ''}`}>
              <img
                src={shelf[lightbox].img}
                alt={shelf[lightbox].alt}
                width={shelf[lightbox].w}
                height={shelf[lightbox].h}
                style={{ transform: `scale(${zoom})` }}
              />
            </div>
            <div className="lightbox__zoom" role="group" aria-label="Zoom the photo">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(1, z - 0.5))}
                disabled={zoom <= 1}
                aria-label="Zoom out"
              >
                −
              </button>
              <span>{zoom.toFixed(1)}×</span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(2.5, z + 0.5))}
                disabled={zoom >= 2.5}
                aria-label="Zoom in"
              >
                +
              </button>
            </div>
            <figcaption>
              <span>{shelf[lightbox].name}</span>
              <em>{shelf[lightbox].note}</em>
              {pieces.some((piece) => piece.img === shelf[lightbox].img) && (
                <button
                  type="button"
                  className="lightbox__piece"
                  onClick={() => {
                    const piece = pieces.find((item) => item.img === shelf[lightbox].img)
                    if (piece) showPiece(piece)
                  }}
                >
                  See the piece →
                </button>
              )}
            </figcaption>
          </figure>
          <button
            type="button"
            className="lightbox__nav lightbox__nav--next"
            onClick={() => {
              setZoom(1)
              setLightbox((i) => ((i ?? 0) + 1) % shelf.length)
            }}
            aria-label="Next photo"
          >
            →
          </button>
        </div>
      )}

      {toast && (
        <div className="toast" role="status" aria-live="polite" key={toast.id}>
          <span>{toast.msg}</span>
          {toast.undo && (
            <button
              type="button"
              className="toast__undo"
              onClick={() => {
                toast.undo?.()
                setToast(null)
              }}
            >
              Undo
            </button>
          )}
        </div>
      )}

      {compareOpen && (
        <>
          <div className="scrim" onClick={() => setCompareOpen(false)} />
          <aside className="sheet glass" role="dialog" aria-modal="true" aria-labelledby="cmp-title">
            <header className="sheet__head">
              <div>
                <p className="eyebrow">Side by side</p>
                <h3 id="cmp-title">
                  Compare <span>{compare.length}/2</span>
                </h3>
                <p className="sheet__ref">Pick two pieces</p>
              </div>
              <button
                type="button"
                className="sheet__close"
                onClick={() => setCompareOpen(false)}
                aria-label="Close compare"
                autoFocus
              >
                ×
              </button>
            </header>

            {comparePieces.length ? (
              <div className="cmp">
                {comparePieces.map((piece) => (
                  <div className="cmp__row" key={piece.name}>
                    <img
                      src={piece.img}
                      alt={piece.alt}
                      width={880}
                      height={1184}
                      loading="lazy"
                      decoding="async"
                    />
                    <div className="cmp__info">
                      <span className="cmp__name">{piece.name}</span>
                      <span className="cmp__line">{piece.line}</span>
                      <span className="cmp__price">{piece.price}</span>
                      <button
                        type="button"
                        className="text-link"
                        onClick={() => toggleCompare(piece)}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
                <p className="sheet__note">
                  {compare.length < 2
                    ? 'Add one more piece to see them side by side.'
                    : 'The shop sends the price, the colours and the delivery fee in the chat.'}
                </p>
                <div className="cmp__foot">
                  <button type="button" className="button button--primary sheet__send" onClick={sendCompare}>
                    Ask about these two
                    <span aria-hidden="true">→</span>
                  </button>
                  <button type="button" className="button button--ghost" onClick={addCompare}>
                    Add both to the bag
                  </button>
                  <button
                    type="button"
                    className="text-link"
                    onClick={() => {
                      setCompare([])
                      setCompareOpen(false)
                      notify('Compare cleared.')
                    }}
                  >
                    Clear compare
                  </button>
                </div>
              </div>
            ) : (
              <div className="sheet__empty">
                <p className="sheet__empty-title">Nothing to compare yet.</p>
                <p className="sheet__note">Tap the ⇄ button on a piece. Pick two pieces to see them side by side.</p>
                <button type="button" className="button button--primary" onClick={() => setCompareOpen(false)}>
                  Back to the pieces
                </button>
              </div>
            )}
          </aside>
        </>
      )}

      {shortcutsOpen && (
        <>
          <div className="scrim" onClick={() => setShortcutsOpen(false)} />
          <section
            className="keys glass"
            role="dialog"
            aria-modal="true"
            aria-labelledby="keys-title"
          >
            <button
              type="button"
              className="sheet__close keys__close"
              onClick={() => setShortcutsOpen(false)}
              aria-label="Close shortcuts"
              autoFocus
            >
              ×
            </button>
            <p className="eyebrow">Keyboard</p>
            <h3 id="keys-title">Shortcuts</h3>
            <ul>
              {shortcuts.map((item) => (
                <li key={item.keys}>
                  <span>{item.what}</span>
                  <kbd>{item.keys}</kbd>
                </li>
              ))}
            </ul>
            <p className="keys__note">These work on a computer keyboard.</p>
          </section>
        </>
      )}

      <div className="printonly" aria-hidden="true">
        <h1>Aniraas Boutique</h1>
        <p>
          Order list · Ref {refCode} · Lusaka, Zambia
        </p>
        {bagRows.length ? (
          <table>
            <thead>
              <tr>
                <th>Qty</th>
                <th>Piece</th>
                <th>Line</th>
              </tr>
            </thead>
            <tbody>
              {bagRows.map(({ piece, qty }) => (
                <tr key={piece.name}>
                  <td>{qty}</td>
                  <td>{piece.name}</td>
                  <td>{piece.line}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No pieces in the bag.</p>
        )}
        {(order.name || order.phone || order.area || order.note) && (
          <div className="printonly__details">
            <h2>Delivery details</h2>
            {order.name && <p>Name: {order.name}</p>}
            {order.phone && <p>Phone: {order.phone}</p>}
            {order.area && <p>Area: {order.area}</p>}
            {order.note && <p>Note: {order.note}</p>}
          </div>
        )}
        <p>
          Send this list on WhatsApp. The shop sends the price of each piece and the delivery fee.
        </p>
      </div>
    </div>
  )
}
