import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { motion, useScroll, useSpring, type Variants } from 'framer-motion'

const ease: [number, number, number, number] = [0.16, 1, 0.3, 1]

const WHATSAPP = 'https://chat.whatsapp.com/FpfGOTasg242nFuasJfpvW'
const INSTAGRAM = 'https://www.instagram.com/aniraas_boutique/'

const BAG_KEY = 'aniraas-bag-v1'
const SAVED_KEY = 'aniraas-saved-v1'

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
  },
  {
    name: 'Premium satin',
    note: 'A soft shine for special days',
    img: '/images/satin.jpg',
    alt: 'Champagne satin hijab draped over a pale oak stand',
  },
  {
    name: 'Jerseys hijab',
    note: 'Soft stretch, holds its shape',
    img: '/images/jersey.jpg',
    alt: 'Dusty rose jersey hijab draped on a travertine plinth',
  },
  {
    name: 'Cotton hijab',
    note: 'Cool and breathable',
    img: '/images/cotton.jpg',
    alt: 'Folded sand beige cotton hijab on a pale travertine surface',
  },
  {
    name: 'Digital print',
    note: 'Fine prints on chiffon',
    img: '/images/print.jpg',
    alt: 'Floral print chiffon hijab in cream and dusty rose',
  },
  {
    name: 'Hijab pins',
    note: 'The small finish to every wrap',
    img: '/images/pins.jpg',
    alt: 'Gold hijab pins on folded blush silk',
  },
  {
    name: 'In stock',
    note: 'This is what is on the shelf',
    img: '/images/store.jpg',
    alt: 'Pale oak shelves with folded hijabs in blush, cream and sage',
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

function Nav({
  bagCount,
  onOpenBag,
}: {
  bagCount: number
  onOpenBag: () => void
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
        <a href="#collection">Collection</a>
        <a href="#lookbook">Lookbook</a>
        <a href="#faq">Questions</a>
        <a href="#story">Our story</a>
        <a href="#contact">Contact</a>
      </nav>
      <div className="nav__right">
        <button className="nav__bag" type="button" onClick={onOpenBag} aria-label={`Open bag, ${bagCount} items`}>
          <span className="nav__bag-label">Bag</span>
          <span className="nav__bag-count">{bagCount}</span>
        </button>
        <a className="nav__cta" href={WHATSAPP} target="_blank" rel="noreferrer">
          Order on WhatsApp
        </a>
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
      aria-label="Chiffon, satin and hijab pins from the shop"
      role="img"
    >
      <span className="stack__ring" aria-hidden="true">
        <span>2m</span>
      </span>
      <figure className="stack__card stack__card--back">
        <img src="/images/pins.jpg" alt="" loading="eager" />
      </figure>
      <figure className="stack__card stack__card--mid">
        <img src="/images/jersey.jpg" alt="" loading="eager" />
      </figure>
      <figure className="stack__card stack__card--main">
        <img src="/images/chiffon.jpg" alt="" loading="eager" />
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
  onSave,
  onOpen,
  onAdd,
}: {
  piece: Piece
  index: number
  saved: boolean
  onSave: () => void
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
        <img src={piece.img} alt={piece.alt} loading="lazy" />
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
function Shelf({ onOpen }: { onOpen: (index: number) => void }) {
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
                <img src={item.img} alt={item.alt} loading="lazy" draggable={false} />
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
        <div className="shelf__dots" role="group" aria-label="Choose a photo">
          {shelf.map((item, i) => (
            <button
              key={item.name}
              type="button"
              className={i === active ? 'is-active' : ''}
              onClick={() => setActive(i)}
              aria-label={item.name}
              aria-current={i === active}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={() => go(1)}
          disabled={active === count - 1}
          aria-label="Next photo"
        >
          →
        </button>
      </div>
      <p className="shelf__hint">Drag the photos. Tap one to see it large.</p>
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
  const [lightbox, setLightbox] = useState<number | null>(null)
  const [toast, setToast] = useState<{ id: number; msg: string } | null>(null)
  const [showTop, setShowTop] = useState(false)

  useEffect(() => writeStore(BAG_KEY, bag), [bag])
  useEffect(() => writeStore(SAVED_KEY, saved), [saved])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 2800)
    return () => window.clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    const locked = Boolean(openPiece) || bagOpen || lightbox !== null
    document.body.style.overflow = locked ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [openPiece, bagOpen, lightbox])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOpenPiece(null)
      setBagOpen(false)
      setLightbox(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 720)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const notify = (msg: string) => setToast({ id: Date.now(), msg })

  const addToBag = (piece: Piece, qty = 1) => {
    setBag((prev) => ({
      ...prev,
      [piece.name]: Math.min(20, (prev[piece.name] ?? 0) + qty),
    }))
    notify(`${piece.name} added to your bag`)
  }

  const changeQty = (name: string, qty: number) => {
    setBag((prev) => {
      const next = { ...prev }
      if (qty <= 0) delete next[name]
      else next[name] = Math.min(20, qty)
      return next
    })
  }

  const toggleSave = (piece: Piece) => {
    const on = saved.includes(piece.name)
    setSaved((prev) => (on ? prev.filter((n) => n !== piece.name) : [...prev, piece.name]))
    notify(on ? `${piece.name} removed from saved` : `${piece.name} saved for later`)
  }

  const bagCount = useMemo(() => Object.values(bag).reduce((sum, n) => sum + n, 0), [bag])

  const bagRows = useMemo(
    () =>
      pieces
        .filter((piece) => bag[piece.name])
        .map((piece) => ({ piece, qty: bag[piece.name] })),
    [bag],
  )

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return pieces.filter((piece) => {
      if (filter !== 'all' && piece.kind !== filter) return false
      if (savedOnly && !saved.includes(piece.name)) return false
      if (!q) return true
      return `${piece.name} ${piece.line} ${piece.note} ${piece.tag}`.toLowerCase().includes(q)
    })
  }, [filter, query, savedOnly, saved])


  const sendOrder = async () => {
    const lines = bagRows.map(({ piece, qty }) => `• ${qty} × ${piece.name}`)
    const text = [
      'Hello Aniraas Boutique!',
      'I would like to order:',
      ...lines,
      '',
      'Please send me the price of each piece and the delivery fee.',
    ].join('\n')
    try {
      await navigator.clipboard.writeText(text)
      notify('Order copied. Paste it in the WhatsApp chat.')
    } catch {
      notify('Open the chat and tell us your order.')
    }
    window.open(WHATSAPP, '_blank', 'noopener,noreferrer')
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
    <div className="page" id="top">
      <Spotlight />
      <motion.div className="progress" style={{ scaleX: progress }} aria-hidden="true" />
      <div className="glow glow--rose" aria-hidden="true" />
      <div className="glow glow--sage" aria-hidden="true" />
      <div className="grain" aria-hidden="true" />

      <Nav bagCount={bagCount} onOpenBag={() => setBagOpen(true)} />

      <main>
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
              <a className="button button--ghost" href={WHATSAPP} target="_blank" rel="noreferrer">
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
            <p className="eyebrow">The collection</p>
            <h2 id="collection-title">
              What we <em>sell</em>.
            </h2>
            <p className="section__text">
              This is the full list from our Instagram page. Each piece is in the shop now. Ask us
              on WhatsApp for the colours and the price.
            </p>
          </motion.div>

          <div className="toolbar">
            <label className="search">
              <span className="search__icon" aria-hidden="true">
                ⌕
              </span>
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search chiffon, satin, pins…"
                aria-label="Search the collection"
              />
              {query && (
                <button type="button" className="search__clear" onClick={() => setQuery('')} aria-label="Clear search">
                  ×
                </button>
              )}
            </label>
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
          </div>

          {visible.length ? (
            <div className="cards">
              {visible.map((piece, i) => (
                <PieceCard
                  key={piece.name}
                  piece={piece}
                  index={i}
                  saved={saved.includes(piece.name)}
                  onSave={() => toggleSave(piece)}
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
                loading="lazy"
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
            <p className="eyebrow">The lookbook</p>
            <h2 id="lookbook-title">
              Swipe the <em>shelf</em>.
            </h2>
            <p className="section__text">
              Seven photos from the shop. Drag them, or use the arrows, to move through the rail.
            </p>
          </motion.div>

          <Shelf onOpen={(index) => setLightbox(index)} />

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

        <section className="promise-band" aria-label="How to order">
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
            <p className="eyebrow">Questions</p>
            <h2 id="faq-title">
              Before you <em>order</em>.
            </h2>
            <p className="section__text">
              These are the questions we get most. If your question is not here, send it to us on
              WhatsApp.
            </p>
          </motion.div>

          <div className="faq__list">
            {faqs.map((item) => (
              <details className="faq__item" key={item.q}>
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
                loading="lazy"
              />
              <figcaption>The boutique · Lusaka</figcaption>
            </figure>
            <figure className="story__small glass">
              <img
                src="/images/cotton.jpg"
                alt="Folded sand beige cotton hijab on a pale travertine surface"
                loading="lazy"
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
            <p className="eyebrow">Our story</p>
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
            <p className="eyebrow">Orders &amp; delivery</p>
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
        <span className="footer__brand">Aniraas Boutique</span>
        <span>© 2026 Aniraas Boutique · Lusaka, Zambia</span>
        <div className="footer__links">
          <a href={INSTAGRAM} target="_blank" rel="noreferrer">
            Instagram
          </a>
          <a href={WHATSAPP} target="_blank" rel="noreferrer">
            WhatsApp
          </a>
          <button type="button" onClick={sharePage}>
            Share
          </button>
          <a href="#top">Back to top</a>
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
        <button type="button" className="stickybar__bag" onClick={() => setBagOpen(true)}>
          Bag
          <span>{bagCount}</span>
        </button>
        <a className="stickybar__wa" href={WHATSAPP} target="_blank" rel="noreferrer">
          Order on WhatsApp
        </a>
      </div>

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
                      <img src={piece.img} alt="" loading="lazy" />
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

                <div className="sheet__foot">
                  <p className="sheet__note">
                    We do not show prices here yet. The shop sends the price of each piece and the
                    delivery fee in the chat.
                  </p>
                  <button type="button" className="button button--primary sheet__send" onClick={sendOrder}>
                    Send this list on WhatsApp
                    <span aria-hidden="true">→</span>
                  </button>
                  <div className="sheet__foot-row">
                    <button type="button" className="text-link" onClick={() => setBagOpen(false)}>
                      Keep looking
                    </button>
                    <button type="button" className="text-link" onClick={() => setBag({})}>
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
              <img src={openPiece.img} alt={openPiece.alt} />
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
            onClick={() => setLightbox((i) => ((i ?? 0) + shelf.length - 1) % shelf.length)}
            aria-label="Previous photo"
          >
            ←
          </button>
          <figure className="lightbox__figure">
            <img src={shelf[lightbox].img} alt={shelf[lightbox].alt} />
            <figcaption>
              <span>{shelf[lightbox].name}</span>
              <em>{shelf[lightbox].note}</em>
            </figcaption>
          </figure>
          <button
            type="button"
            className="lightbox__nav lightbox__nav--next"
            onClick={() => setLightbox((i) => ((i ?? 0) + 1) % shelf.length)}
            aria-label="Next photo"
          >
            →
          </button>
        </div>
      )}

      {toast && (
        <div className="toast" role="status" aria-live="polite" key={toast.id}>
          {toast.msg}
        </div>
      )}
    </div>
  )
}
