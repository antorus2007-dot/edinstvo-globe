import { Suspense, useEffect, useRef } from 'react'
import { Canvas } from '@react-three/fiber'
import * as THREE from 'three'
import { countries } from './data.js'
import { motion } from './motion.js'
import { bindScroll, playIntro } from './scroll.js'
import Experience from './scene/Experience.jsx'

const mobileQuery = '(max-width: 820px)'

export default function App() {
  const labelRef = useRef(null)

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    motion.reduced = reduced
    if (reduced) document.documentElement.classList.add('reduced')

    let stop = () => {}
    let cancel = false

    const start = async () => {
      if (document.fonts?.ready) await document.fonts.ready
      if (!motion.assets) {
        await new Promise((resolve) => {
          window.addEventListener('orbita-ready', resolve, { once: true })
        })
      }
      if (cancel) return
      playIntro(reduced)
      stop = bindScroll(reduced)
    }

    start()
    return () => {
      cancel = true
      stop()
    }
  }, [])

  const narrow = typeof window !== 'undefined' && window.matchMedia(mobileQuery).matches
  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const cap = reduced ? 1 : narrow ? 1.15 : 1.35

  return (
    <>
      <div id="canvas-root">
        <Canvas
          camera={{ position: [0.2, 0.98, 5.7], fov: 30, near: 0.1, far: 80 }}
          dpr={[1, cap]}
          performance={{ min: 0.75 }}
          gl={{
            antialias: !narrow,
            alpha: false,
            powerPreference: 'high-performance',
            stencil: false,
          }}
          onCreated={({ gl }) => {
            gl.toneMapping = THREE.ACESFilmicToneMapping
            gl.toneMappingExposure = 1.05
          }}
        >
          <Suspense fallback={null}>
            <Experience labelRef={labelRef} />
          </Suspense>
        </Canvas>
      </div>

      <div className="plaque" ref={labelRef}>
        <span className="plaque-idx">01</span>
        <span className="plaque-name">Россия</span>
      </div>

      <header className="site-header">
        <span className="start">
          <i className="mark" aria-hidden="true" />
          Наблюдение
        </span>
        <span className="brand">Орбита</span>
        <span className="end">2026</span>
      </header>

      <div className="rail" aria-hidden="true">
        <b data-rail>01</b>
      </div>

      <p className="status">Собираем орбиту</p>

      <main className="overlay">
        <section className="hero" data-cam="hero" data-idx="01">
          <div className="hero-scrim" />
          <div className="hero-copy">
            <p className="hero-kicker">Россия и дружественные страны</p>
            <h1 className="hero-title">
              <span className="line"><span>Един</span></span>
              <span className="line"><span>ство</span></span>
            </h1>
            <i className="hairline" />
            <p className="hero-lead">Двадцать три государства на одной орбите.</p>
          </div>
          <div className="hero-foot">
            <span>Тяните сферу</span>
            <span>Стрелки вращают</span>
            <span>23 флага</span>
          </div>
        </section>

        <section className="manifesto" data-cam="manifesto" data-idx="02">
          <div className="manifesto-sticky">
            <div className="manifesto-inner">
              <p className="idx">02 — Манифест</p>
              <h2>
                Единство не требует одинаковости. Разным голосам достаточно одного <em>горизонта</em>.
              </h2>
              <p>
                На этом кольце — участники БРИКС и страны, связанные с Россией долгим партнёрством.
                Бразилия и Индия, Китай и Южная Африка, Египет, Эфиопия, Иран, Объединённые Арабские
                Эмираты, Индонезия. Рядом Беларусь и Армения, Казахстан, Кыргызстан, Узбекистан,
                Таджикистан, Сербия, Венесуэла, Куба, Вьетнам, Лаос, Монголия, Никарагуа.
              </p>
              <p>
                Флаги не собраны в один герб. Каждый висит отдельно, крепление общее — как и сам
                разговор: разные голоса, одна орбита.
              </p>
            </div>
          </div>
        </section>

        <section className="countries" data-cam="countries" data-idx="03">
          <div className="countries-col">
            <p className="idx">03 — Кольцо</p>
            <p className="countries-note">
              Порядок — по долготе столиц, с запада на восток. Метка стоит у действующих участников БРИКС.
            </p>
            <div className="ledger">
              {countries.map((c, i) => (
                <div
                  key={c.code}
                  className="row"
                  data-code={c.code}
                  role="button"
                  tabIndex={0}
                  onPointerEnter={() => { motion.pinned = c.code }}
                  onPointerLeave={() => { motion.pinned = null }}
                  onFocus={() => { motion.pinned = c.code }}
                  onBlur={() => { motion.pinned = null }}
                >
                  <span className="num">{String(i + 1).padStart(2, '0')}</span>
                  <span className="name">{c.name}</span>
                  <span className="meta">
                    {c.brics ? <em>БРИКС</em> : null}
                    <span>{c.region}</span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="close" data-cam="close" data-idx="04">
          <div className="close-sticky">
            <p className="idx">04 — Горизонт</p>
            <div className="close-grid">
              <h2 className="close-title">
                <span>Одна</span>
                <span>земля<span className="dot">.</span></span>
              </h2>
              <p className="close-aside">
                Флаги не сливаются в один цвет. Они остаются собой — и всё же идут рядом.
              </p>
            </div>
            <footer className="colophon">
              <span>Прототип наблюдения</span>
              <span>Земля — NASA Blue Marble</span>
              <span>Unbounded · Manrope</span>
            </footer>
          </div>
        </section>
      </main>
    </>
  )
}
