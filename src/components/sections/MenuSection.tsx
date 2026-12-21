import { LoaderCircle, RefreshCw, UtensilsCrossed } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { weddingConfig } from '@/config/weddingConfig'
import { useIsVisible } from '@/hooks/useIsVisible'
import { fetchPublicMenus } from '@/lib/menus'
import type { MenuDish, MenuWithDishes } from '@/lib/menus'
import { SECTION_IDS } from '@/lib/sections'
import { AllergenList } from '@/components/menu/AllergenBadge'
import { Reveal } from '@/components/ui/Reveal'
import { SectionHeading } from '@/components/ui/SectionHeading'

const { menu: copy } = weddingConfig

type MenuStatus = 'loading' | 'ready' | 'error'

interface DishGroup {
  key: string
  category: string | null
  dishes: MenuDish[]
}

/** Agrupa los platos por su momento del menú conservando el orden de llegada. */
function groupDishesByCategory(dishes: MenuDish[]): DishGroup[] {
  const groups: DishGroup[] = []
  const byKey = new Map<string, DishGroup>()

  for (const dish of dishes) {
    const key = dish.category ?? ''
    let group = byKey.get(key)
    if (!group) {
      group = { key: key || 'sin-categoria', category: dish.category, dishes: [] }
      byKey.set(key, group)
      groups.push(group)
    }
    group.dishes.push(dish)
  }

  return groups
}

function MenuDishGroups({ dishes }: { dishes: MenuDish[] }) {
  const groups = groupDishesByCategory(dishes)

  return (
    <div className="space-y-5">
      {groups.map((group) => (
        <div key={group.key}>
          {group.category ? (
            <h4 className="text-[0.68rem] font-medium uppercase tracking-[0.18em] text-gold">
              {group.category}
            </h4>
          ) : null}
          <ul className={group.category ? 'mt-2.5 space-y-3.5' : 'space-y-3.5'}>
            {group.dishes.map((dish) => (
              <li key={dish.id}>
                <p className="text-sm font-medium leading-snug text-ink">{dish.name}</p>
                {dish.description ? (
                  <p className="mt-1 text-xs leading-relaxed text-ink-soft">
                    {dish.description}
                  </p>
                ) : null}
                <AllergenList codes={dish.allergens} className="mt-2.5" />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}

/**
 * Sección publica del menú. Carga los menús y platos gestionados desde el
 * panel (lectura anon permitida por RLS) al acercarse a la sección.
 */
export function MenuSection() {
  const [sectionRef, visible] = useIsVisible<HTMLElement>()
  const [status, setStatus] = useState<MenuStatus>('loading')
  const [menus, setMenus] = useState<MenuWithDishes[]>([])
  const requestedRef = useRef(false)

  const loadMenus = useCallback(async () => {
    setStatus('loading')
    try {
      const list = await fetchPublicMenus()
      setMenus(list)
      setStatus('ready')
    } catch {
      setStatus('error')
    }
  }, [])

  useEffect(() => {
    if (!visible || requestedRef.current) return
    requestedRef.current = true
    void loadMenus()
  }, [visible, loadMenus])

  return (
    <section
      ref={sectionRef}
      id={SECTION_IDS.menu}
      aria-labelledby="menu-title"
      className="section"
    >
      <div className="container-page">
        <SectionHeading
          titleId="menu-title"
          eyebrow={copy.section.eyebrow}
          title={copy.section.title}
          description={copy.section.description}
        />

        <Reveal className="mx-auto mt-5 max-w-2xl text-center">
          <p className="text-xs leading-relaxed text-ink-soft">{copy.allergensHint}</p>
        </Reveal>

        {status === 'loading' ? (
          <div
            role="status"
            className="card mx-auto mt-9 flex max-w-md items-center justify-center gap-2.5 p-8 text-sm text-ink-soft"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden />
            {copy.loadingLabel}
          </div>
        ) : status === 'error' ? (
          <div
            role="alert"
            className="card mx-auto mt-9 flex max-w-md flex-col items-center gap-3 p-7 text-center"
          >
            <p className="text-sm leading-relaxed text-danger">{copy.errorLabel}</p>
            <button
              type="button"
              className="btn btn-secondary min-h-10 px-4 py-2 text-xs"
              onClick={() => void loadMenus()}
            >
              <RefreshCw className="size-3.5" aria-hidden />
              {copy.retryLabel}
            </button>
          </div>
        ) : menus.length === 0 ? (
          <div className="card mx-auto mt-9 flex max-w-md flex-col items-center gap-3 px-6 py-10 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-accent-soft text-accent-strong">
              <UtensilsCrossed className="size-5" strokeWidth={1.6} aria-hidden />
            </span>
            <h3 className="font-display text-2xl font-medium text-ink">{copy.emptyTitle}</h3>
            <p className="max-w-sm text-sm leading-relaxed text-ink-soft">{copy.emptyMessage}</p>
          </div>
        ) : (
          <div className="mx-auto mt-9 grid max-w-4xl gap-5 md:grid-cols-2">
            {menus.map((menu, index) => (
              <Reveal key={menu.id} delay={index * 0.05} className="h-full">
                <article className="card flex h-full flex-col p-5 sm:p-6">
                  <h3 className="font-display text-[1.75rem] font-medium leading-tight text-ink">
                    {menu.name}
                  </h3>
                  {menu.description ? (
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">
                      {menu.description}
                    </p>
                  ) : null}

                  <div className="mt-5 flex-1">
                    {menu.dishes.length === 0 ? (
                      <p className="rounded-field border border-dashed border-line-strong bg-bg/60 px-4 py-3 text-xs leading-relaxed text-ink-soft">
                        {copy.dishesEmpty}
                      </p>
                    ) : (
                      <MenuDishGroups dishes={menu.dishes} />
                    )}
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
