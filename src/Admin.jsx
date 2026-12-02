import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { resizeImage } from './lib/images'
import { dishImageUrl, formatPrice, supabase } from './lib/supabase'

const emptyForm = {
  name_tr: '',
  name_ar: '',
  price: '',
}

export default function Admin() {
  const [session, setSession] = useState(null)
  const [ready, setReady] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authError, setAuthError] = useState('')
  const [dishes, setDishes] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [file, setFile] = useState(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const previous = document.documentElement.dir
    document.documentElement.dir = 'ltr'
    document.documentElement.lang = 'tr'
    return () => {
      document.documentElement.dir = previous
    }
  }, [])

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setReady(true)
    })
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next)
    })
    return () => listener.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!session) return
    loadMenu()
  }, [session])

  async function loadMenu() {
    const { data, error } = await supabase.from('dishes').select('*').order('sort_order')
    if (error) {
      setMessage(error.message)
      return
    }
    setDishes(data)
  }

  async function signIn(event) {
    event.preventDefault()
    setAuthError('')
    setBusy(true)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    setBusy(false)
    if (error) setAuthError(error.message)
  }

  async function signOut() {
    await supabase.auth.signOut()
    setDishes([])
  }

  async function uploadPhoto(imageFile) {
    const prepared = await resizeImage(imageFile)
    const path = `${crypto.randomUUID()}.jpg`
    const { error } = await supabase.storage.from('dish-images').upload(path, prepared, {
      contentType: prepared.type || 'image/jpeg',
      upsert: false,
    })
    if (error) throw error
    return path
  }

  async function addDish(event) {
    event.preventDefault()
    setMessage('')
    setBusy(true)
    try {
      const image_path = file ? await uploadPhoto(file) : null
      const sort_order = dishes.length + 1
      const { error } = await supabase.from('dishes').insert({
        name_tr: form.name_tr.trim(),
        name_ar: form.name_ar.trim(),
        price: Number(form.price),
        image_path,
        sort_order,
      })
      if (error) throw error
      setForm(emptyForm)
      setFile(null)
      event.target.reset()
      await loadMenu()
    } catch (error) {
      setMessage(error.message)
    } finally {
      setBusy(false)
    }
  }

  async function saveDish(dish, patch, imageFile) {
    if ('name_tr' in patch && (!patch.name_tr || !patch.name_ar || !Number.isFinite(patch.price))) {
      setMessage('İki dilde ad ve fiyat gerekli.')
      return
    }
    setMessage('')
    setBusy(true)
    try {
      const next = { ...patch }
      if (imageFile) next.image_path = await uploadPhoto(imageFile)
      const { error } = await supabase.from('dishes').update(next).eq('id', dish.id)
      if (error) throw error
      await loadMenu()
    } catch (error) {
      setMessage(error.message)
    } finally {
      setBusy(false)
    }
  }

  async function removeDish(dish) {
    if (!window.confirm(`${dish.name_tr} silinsin mi?`)) return
    setBusy(true)
    const { error } = await supabase.from('dishes').delete().eq('id', dish.id)
    if (dish.image_path && !dish.image_path.startsWith('http')) {
      await supabase.storage.from('dish-images').remove([dish.image_path])
    }
    setBusy(false)
    if (error) {
      setMessage(error.message)
      return
    }
    await loadMenu()
  }

  if (!ready) return <p className="status">…</p>

  if (!session) {
    return (
      <div className="page admin">
        <header className="top">
          <div>
            <p className="eyebrow">Yönetim</p>
            <h1>Süleyman Usta</h1>
          </div>
          <Link className="text-link" to="/">Menü</Link>
        </header>
        <form className="login" onSubmit={signIn}>
          <p className="hint">
            Supabase → Authentication → Users kısmından bir kullanıcı oluşturun, sonra buradan girin.
          </p>
          <label>
            E-posta
            <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
          </label>
          <label>
            Şifre
            <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required />
          </label>
          {authError && <p className="error">{authError}</p>}
          <button type="submit" disabled={busy}>Giriş</button>
        </form>
      </div>
    )
  }

  return (
    <div className="page admin">
      <header className="top">
        <div>
          <p className="eyebrow">Yönetim</p>
          <h1>Süleyman Usta</h1>
        </div>
        <div className="header-actions">
          <Link className="text-link" to="/">Menü</Link>
          <button type="button" className="ghost" onClick={signOut}>Çıkış</button>
        </div>
      </header>

      <form className="panel" onSubmit={addDish}>
        <h2>Yemek ekle</h2>
        <div className="fields">
          <label>
            Türkçe ad
            <input
              value={form.name_tr}
              onChange={(event) => setForm({ ...form, name_tr: event.target.value })}
              required
            />
          </label>
          <label>
            Arapça ad
            <input
              dir="rtl"
              value={form.name_ar}
              onChange={(event) => setForm({ ...form, name_ar: event.target.value })}
              required
            />
          </label>
          <label>
            Fiyat (₺)
            <input
              type="number"
              min="0"
              step="0.01"
              value={form.price}
              onChange={(event) => setForm({ ...form, price: event.target.value })}
              required
            />
          </label>
          <label>
            Fotoğraf
            <input type="file" accept="image/*" onChange={(event) => setFile(event.target.files?.[0] || null)} />
          </label>
        </div>
        <button type="submit" disabled={busy}>Kaydet</button>
      </form>

      {message && <p className="error">{message}</p>}

      <div className="admin-list">
        {dishes.map((dish) => (
          <DishEditor
            key={dish.id}
            dish={dish}
            busy={busy}
            onSave={saveDish}
            onDelete={removeDish}
          />
        ))}
      </div>
    </div>
  )
}

function DishEditor({ dish, busy, onSave, onDelete }) {
  const [nameTr, setNameTr] = useState(dish.name_tr)
  const [nameAr, setNameAr] = useState(dish.name_ar)
  const [price, setPrice] = useState(String(dish.price))
  const [visible, setVisible] = useState(dish.visible)
  const photo = dishImageUrl(dish.image_path)

  useEffect(() => {
    setNameTr(dish.name_tr)
    setNameAr(dish.name_ar)
    setPrice(String(dish.price))
    setVisible(dish.visible)
  }, [dish])

  return (
    <article className="editor">
      {photo ? <img src={photo} alt="" /> : <div className="placeholder" />}
      <div className="editor-fields">
        <label>
          Türkçe
          <input value={nameTr} onChange={(event) => setNameTr(event.target.value)} />
        </label>
        <label>
          العربية
          <input dir="rtl" value={nameAr} onChange={(event) => setNameAr(event.target.value)} />
        </label>
        <label>
          Fiyat
          <input type="number" min="0" step="0.01" value={price} onChange={(event) => setPrice(event.target.value)} />
        </label>
        <label className="check">
          <input type="checkbox" checked={visible} onChange={(event) => setVisible(event.target.checked)} />
          Menüde görünsün
        </label>
        <p className="hint">Şu an: {formatPrice(dish.price)}</p>
        <div className="row-actions">
          <button
            type="button"
            disabled={busy}
            onClick={() => onSave(dish, {
              name_tr: nameTr.trim(),
              name_ar: nameAr.trim(),
              price: Number(price),
              visible,
            })}
          >
            Güncelle
          </button>
          <label className="file-btn">
            Fotoğraf
            <input
              type="file"
              accept="image/*"
              disabled={busy}
              onChange={(event) => {
                const next = event.target.files?.[0]
                event.target.value = ''
                if (next) onSave(dish, {}, next)
              }}
            />
          </label>
          <button type="button" className="ghost" disabled={busy} onClick={() => onDelete(dish)}>Sil</button>
        </div>
      </div>
    </article>
  )
}
