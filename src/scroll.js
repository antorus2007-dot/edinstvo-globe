import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { CAM } from './config.js'
import { motion } from './motion.js'

gsap.registerPlugin(ScrollTrigger)

function lerpCam(a, b, t) {
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    z: a.z + (b.z - a.z) * t,
    lx: a.lx + (b.lx - a.lx) * t,
    ly: a.ly + (b.ly - a.ly) * t,
    lz: a.lz + (b.lz - a.lz) * t,
  }
}

function sampleCam(y) {
  const nodes = [...document.querySelectorAll('section[data-cam]')]
  const span = document.documentElement.scrollHeight - window.innerHeight
  if (!nodes.length) return { chosen: CAM.hero, idx: '01', span }

  const mark = y + window.innerHeight * 0.42
  let index = 0
  for (let i = 0; i < nodes.length; i++) {
    if (mark >= nodes[i].offsetTop) index = i
  }

  const el = nodes[index]
  const next = nodes[index + 1]
  const cam = CAM[el.dataset.cam] ?? CAM.hero
  if (!next) return { chosen: cam, idx: el.dataset.idx, span }

  const end = el.offsetTop + el.offsetHeight
  const trans = Math.min(window.innerHeight * 0.85, Math.max(240, el.offsetHeight * 0.28))
  const transStart = end - trans
  if (mark < transStart) return { chosen: cam, idx: el.dataset.idx, span }

  const t = Math.min(1, (mark - transStart) / trans)
  const k = t * t * (3 - 2 * t)
  const nextCam = CAM[next.dataset.cam] ?? cam
  return { chosen: lerpCam(cam, nextCam, k), idx: el.dataset.idx, span }
}

export function playIntro(reduced) {
  const status = document.querySelector('.status')
  status?.classList.add('is-gone')

  if (reduced) {
    motion.reveal = 1
    motion.settle = 1
    return
  }

  const spans = document.querySelectorAll('.hero-title .line span')
  spans.forEach((el) => {
    el.style.transform = 'none'
  })
  const hair = document.querySelector('.hairline')
  if (hair) hair.style.transform = 'none'

  gsap.timeline({ defaults: { ease: 'power3.out' } })
    .fromTo(
      '.hairline',
      { scaleX: 0 },
      { scaleX: 1, duration: 1.05, ease: 'power2.inOut', immediateRender: true },
      0,
    )
    .fromTo(
      spans,
      { yPercent: 110 },
      { yPercent: 0, duration: 1.2, stagger: 0.08, immediateRender: true },
      0.18,
    )
    .fromTo(
      '.hero-kicker, .hero-lead',
      { opacity: 0, y: 14 },
      { opacity: 1, y: 0, duration: 0.8, stagger: 0.06 },
      0.42,
    )
    .fromTo(
      '.site-header, .hero-foot, .rail',
      { opacity: 0 },
      { opacity: 1, duration: 0.7 },
      0.72,
    )
    .to(motion, { reveal: 1, duration: 1.8, ease: 'power2.out' }, 0.05)
    .to(motion, { settle: 1, duration: 2.15, ease: 'power2.inOut' }, 0.28)
}

export function bindScroll(reduced) {
  const fine = window.matchMedia('(pointer: fine)').matches
  let lenis
  let ticker

  const apply = () => {
    const { chosen, idx, span } = sampleCam(window.scrollY)
    motion.cam.x = chosen.x
    motion.cam.y = chosen.y
    motion.cam.z = chosen.z
    motion.cam.lx = chosen.lx
    motion.cam.ly = chosen.ly
    motion.cam.lz = chosen.lz
    motion.scrollTurn = reduced ? 0 : (window.scrollY / Math.max(1, span)) * 0.65

    const rail = document.querySelector('[data-rail]')
    if (rail && rail.textContent !== idx) rail.textContent = idx

    if (!reduced && (motion.reveal > 0.98 || window.scrollY > 8)) {
      const hero = document.querySelector('.hero')
      const copy = document.querySelector('.hero-copy')
      const foot = document.querySelector('.hero-foot')
      if (hero && copy && foot) {
        const p = Math.min(1, window.scrollY / (hero.offsetHeight * 0.72))
        const o = String(1 - p)
        copy.style.opacity = o
        foot.style.opacity = o
      }
    }
  }

  apply()

  const onScroll = () => {
    ScrollTrigger.update()
    apply()
  }

  if (!reduced && fine) {
    lenis = new Lenis({
      duration: 1.12,
      smoothWheel: true,
      wheelMultiplier: 0.9,
    })
    lenis.on('scroll', onScroll)
    ticker = (time) => lenis.raf(time * 1000)
    gsap.ticker.add(ticker)
    gsap.ticker.lagSmoothing(0)
  } else {
    window.addEventListener('scroll', onScroll, { passive: true })
  }

  const onResize = () => {
    ScrollTrigger.refresh()
    apply()
  }
  window.addEventListener('resize', onResize)

  const ctx = gsap.context(() => {
    if (reduced) return
    gsap.from('.manifesto-inner', {
      y: 28,
      ease: 'none',
      scrollTrigger: {
        trigger: '.manifesto',
        start: 'top 78%',
        end: 'top 32%',
        scrub: true,
      },
    })
    gsap.from('.close-title', {
      y: 40,
      ease: 'none',
      scrollTrigger: {
        trigger: '.close',
        start: 'top 80%',
        end: 'top 40%',
        scrub: true,
      },
    })
  })

  return () => {
    ctx.revert()
    window.removeEventListener('resize', onResize)
    if (lenis) {
      gsap.ticker.remove(ticker)
      lenis.destroy()
    } else {
      window.removeEventListener('scroll', onScroll)
    }
  }
}
