import { useState, useEffect } from 'react'

const useTheme = () => {
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('theme') || 'light'
  })

  const [colorTheme, setColorThemeState] = useState(() => {
    return localStorage.getItem('colorTheme') || 'default'
  })

  useEffect(() => {
    const root = document.documentElement
    if (theme === 'dark') {
      root.classList.add('dark')
    } else {
      root.classList.remove('dark')
    }
    localStorage.setItem('theme', theme)
  }, [theme])

  useEffect(() => {
    const root = document.documentElement
    if (colorTheme === 'default') {
      root.removeAttribute('data-color-theme')
    } else {
      root.setAttribute('data-color-theme', colorTheme)
    }
    localStorage.setItem('colorTheme', colorTheme)
  }, [colorTheme])

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
  }

  const setColorTheme = (color) => {
    setColorThemeState(color)
  }

  return { theme, toggleTheme, colorTheme, setColorTheme }
}

export default useTheme
