import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { copy } from './copy'
import { dishImageUrl, formatPrice, supabase } from './lib/supabase'

export default function Menu({ lang, setLang }) {
  const t = copy[lang]
  const [dishes, setDishes] = useState([])
  const [status, setStatus] = useState('loading')

  useEffect(() => {
    document.documentElement.lang = lang === 'ar' ? 'ar' : 'tr'
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
  }, [lang])

  useEffect(() => {
    let ignore = false

    async function load() {
      setStatus('loading')
      const { data, error } = await supabase
        .from('dishes')
        .select('id, name_tr, name_ar, price, image_path, sort_order')
        .eq('visible', true)
        .order('sort_order')

      if (ignore) return
      if (error) {
        setStatus('error')
        return
      }

      setDishes(data)
      setStatus('ready')
    }

    load()
    return () => {
      ignore = true
    }
  }, [])

  const nameKey = lang === 'ar' ? 'name_ar' : 'name_tr'

  return (
    <div className="page">
      <header className="top">
        <div>
          <p className="eyebrow">{t.menu}</p>
          <h1>Süleyman Usta</h1>
        </div>
        <div className="lang" role="group" aria-label={t.menu}>
          <button type="button" className={lang === 'tr' ? 'on' : ''} onClick={() => setLang('tr')}>
            Türkçe
          </button>
          <button type="button" className={lang === 'ar' ? 'on' : ''} onClick={() => setLang('ar')}>
            العربية
          </button>
        </div>
      </header>

      <main>
        {status === 'loading' && <p className="status">…</p>}
        {status === 'error' && <p className="status">{t.loadError}</p>}
        {status === 'ready' && dishes.length === 0 && <p className="status">{t.empty}</p>}

        {status === 'ready' && dishes.length > 0 && (
          <div className="grid">
            {dishes.map((dish) => {
              const photo = dishImageUrl(dish.image_path)
              return (
                <article key={dish.id} className="card">
                  {photo ? (
                    <img src={photo} alt={dish[nameKey]} />
                  ) : (
                    <div className="placeholder" aria-hidden="true" />
                  )}
                  <div className="card-body">
                    <h3>{dish[nameKey]}</h3>
                    <p className="price">{formatPrice(dish.price)}</p>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </main>

      <footer>
        <Link to="/admin">{t.admin}</Link>
      </footer>
    </div>
  )
}
