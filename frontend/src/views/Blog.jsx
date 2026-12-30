// The blog (lib/blog.ts has the posts):
//
//   /blog          every post, newest first
//   /blog/:slug    one post, with a way into its exercise's own sheet
//
// English only for now: these screens are new to this fork and not in the locale packs yet.
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { postBySlug, posts, readMinutes } from '../lib/blog.ts'
import { EXIDX } from '../lib/exercises.ts'
import { exerciseNameText, fmtDate } from '../lib/format.ts'
import Icon from '../components/Icon.jsx'
import Media, { Thumb } from '../components/Media.jsx'
import { Button, Row, Section } from '../components/ui.jsx'
import { exerciseDetailSheet } from '../sheets.jsx'
import '../blog.css'

const meta = p => fmtDate(p.date, true, true) + ' · ' + readMinutes(p) + ' min read'

/** The newest posts as a card for Home. */
export function BlogCard() {
  const nav = useNavigate()
  const [first, ...rest] = posts()
  if (!first) return null
  return <div className="card blog-home">
    <div className="card-head">
      <div className="card-head-t"><div className="card-head-title">From the blog</div></div>
      <button type="button" className="blog-all" onClick={() => nav('/blog')}>All posts<Icon name="chevronRight" /></button>
    </div>
    <button type="button" className="blog-lead" onClick={() => nav('/blog/' + first.slug)}>
      {EXIDX[first.exId] && <span className="blog-thumb" aria-hidden="true"><Thumb ex={EXIDX[first.exId]} /></span>}
      <span className="blog-lead-t"><b>{first.title}</b><span>{first.summary}</span></span>
    </button>
    {rest.slice(0, 2).map(p => <button type="button" className="blog-more" key={p.slug} onClick={() => nav('/blog/' + p.slug)}>
      <span>{p.title}</span><Icon name="chevronRight" />
    </button>)}
  </div>
}

export default function Blog() {
  const nav = useNavigate()
  return <div className="narrow blog">
    <div className="hdr">
      <button className="iconbtn" data-back="/home" onClick={() => nav('/home')} aria-label="Home"><Icon name="chevronLeft" /></button>
      <div style={{ flex: 1, marginInlineStart: 12 }}><h1>Blog</h1><div className="sub">Training, one exercise at a time</div></div>
    </div>
    {posts().map(p => <button type="button" className="card blog-item" key={p.slug} onClick={() => nav('/blog/' + p.slug)}>
      <span className="blog-item-h">
        {EXIDX[p.exId] && <span className="blog-thumb" aria-hidden="true"><Thumb ex={EXIDX[p.exId]} /></span>}
        <span className="blog-item-t">
          <span className="blog-tag">{EXIDX[p.exId] ? exerciseNameText(EXIDX[p.exId]) : 'Training'}</span>
          <b>{p.title}</b>
        </span>
      </span>
      <span className="blog-sum">{p.summary}</span>
      <span className="blog-meta">{meta(p)}</span>
    </button>)}
  </div>
}

export function BlogPost() {
  const nav = useNavigate()
  const { slug } = useParams()
  const post = postBySlug(slug)
  if (!post) return <Navigate to="/blog" replace />
  const ex = EXIDX[post.exId]
  const others = posts().filter(p => p.slug !== post.slug)
  return <div className="narrow blog">
    <div className="hdr">
      <button className="iconbtn" data-back="/blog" onClick={() => nav('/blog')} aria-label="Blog"><Icon name="chevronLeft" /></button>
      <div style={{ flex: 1, marginInlineStart: 12 }}><div className="sub">{meta(post)}</div></div>
    </div>
    <article className="blog-post">
      <h1>{post.title}</h1>
      <p className="blog-intro">{post.summary}</p>
      {/* The exercise's own picture or animation, the one the library shows. */}
      {ex && <figure className="blog-fig"><Media ex={ex} /><figcaption>{exerciseNameText(ex)}</figcaption></figure>}
      {post.sections.map(s => <section key={s.h}>
        <h2>{s.h}</h2>
        {(s.p || []).map((x, i) => <p key={i}>{x}</p>)}
        {s.list && <ul>{s.list.map((x, i) => <li key={i}>{x}</li>)}</ul>}
      </section>)}
    </article>
    {ex && <div className="card blog-ex">
      <div className="muted small">The exercise in this post</div>
      <b>{exerciseNameText(ex)}</b>
      <Button variant="primary" icon="dumbbell" onClick={() => exerciseDetailSheet(ex)}>See how it is done</Button>
    </div>}
    <Section title="More from the blog">
      {others.map(p => <Row key={p.slug} icon="note" iconTint="var(--acc)" title={p.title} subtitle={meta(p)} accessory="chevron"
        onClick={() => { nav('/blog/' + p.slug); globalThis.scrollTo?.(0, 0) }} />)}
    </Section>
  </div>
}
