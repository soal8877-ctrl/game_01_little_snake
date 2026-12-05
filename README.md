# Змейка

Классическая змейка в браузере (Vite + TypeScript). Подходит для деплоя на [Vercel](https://vercel.com).

## Локально

```powershell
npm install
npm run dev
```

Открой адрес из терминала (обычно http://localhost:5173).

## Сборка

```powershell
npm run build
npm run preview
```

## Деплой на Vercel

### Через сайт

1. Залей проект в GitHub (или GitLab / Bitbucket).
2. На [vercel.com](https://vercel.com) → **Add New Project** → выбери репозиторий.
3. Vercel сам подхватит Vite (`Build`: `npm run build`, `Output`: `dist`). Нажми **Deploy**.

### Через CLI

```powershell
npm install -g vercel
vercel login
vercel
```

Для продакшена:

```powershell
vercel --prod
```

## Управление

- Стрелки или **W A S D**
- **Пробел** — пауза
- На телефоне — свайп по игровому полю

Рекорд сохраняется в `localStorage` браузера.