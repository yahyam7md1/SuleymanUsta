import { useEffect, useState } from 'react'
import { HashRouter, Route, Routes } from 'react-router-dom'
import Admin from './Admin'
import Menu from './Menu'

export default function App() {
  const [lang, setLang] = useState(() => localStorage.getItem('lang') === 'ar' ? 'ar' : 'tr')

  useEffect(() => {
    localStorage.setItem('lang', lang)
  }, [lang])

  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<Menu lang={lang} setLang={setLang} />} />
        <Route path="/admin" element={<Admin />} />
      </Routes>
    </HashRouter>
  )
}
