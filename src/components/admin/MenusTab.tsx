import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ChefHat,
  Pencil,
  Plus,
  Trash2,
  TriangleAlert,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { weddingConfig } from '@/config/weddingConfig'
import {
  EMPTY_MENU_FORM,
  dishToFormValues,
  emptyDishForm,
  menuToFormValues,
  toDishDbPayload,
  toMenuDbPayload,
} from '@/lib/adminMenus'
import type { DishFormValues, MenuFormValues } from '@/lib/adminMenus'
import { normalizeAllergens } from '@/lib/allergens'
import { cn } from '@/lib/cn'
import type { DishRowDb, GuestRowDb, MenuRowDb } from '@/lib/database.types'
import { formatTemplate } from '@/lib/format'
import { nextPosition, reorderItem, sortDishes, sortMenus } from '@/lib/menus'
import { supabase } from '@/lib/supabase'
import { AllergenList } from '@/components/menu/AllergenBadge'
import { ConfirmBar } from '@/components/admin/ConfirmBar'
import { DishForm } from '@/components/admin/DishForm'
import { MenuForm } from '@/components/admin/MenuForm'

const { admin } = weddingConfig
const copy = admin.menus

type Banner = { kind: 'success' | 'error'; text: string }
type SaveResult = { ok: true } | { ok: false; message: string }
type MenuFormState = { mode: 'create' } | { mode: 'edit'; id: string } | null
type DishFormState =
  | { mode: 'create'; menuId: string }
  | { mode: 'edit'; id: string }
  | null
type ConfirmState =
  | { type: 'menu'; menu: MenuRowDb }
  | { type: 'dish'; dish: DishRowDb }
  | null

interface IconActionProps {
  icon: LucideIcon
  label: string
  onClick: () => void
  disabled?: boolean
  tone?: 'default' | 'danger'
}

function IconAction({ icon: Icon, label, onClick, disabled, tone = 'default' }: IconActionProps) {
  return (
    <button
      type="button"
      className={cn(
        'flex size-9 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-ink-soft transition-colors disabled:cursor-not-allowed disabled:opacity-40',
        tone === 'danger'
          ? 'hover:border-danger hover:text-danger'
          : 'hover:border-accent hover:text-accent-strong',
      )}
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
    >
      <Icon className="size-4" aria-hidden />
    </button>
  )
}

interface MenusTabProps {
  menus: MenuRowDb[]
  dishes: DishRowDb[]
  guests: GuestRowDb[]
  onRefresh: () => Promise<void>
}

export function MenusTab({ menus, dishes, guests, onRefresh }: MenusTabProps) {
  const [menuForm, setMenuForm] = useState<MenuFormState>(null)
  const [dishForm, setDishForm] = useState<DishFormState>(null)
  const [confirmAction, setConfirmAction] = useState<ConfirmState>(null)
  const [banner, setBanner] = useState<Banner | null>(null)
  const [actionBusy, setActionBusy] = useState(false)
  const [ordering, setOrdering] = useState(false)
  const formRef = useRef<HTMLDivElement>(null)

  const sortedMenus = useMemo(() => sortMenus(menus), [menus])

  const dishesByMenu = useMemo(() => {
    const map = new Map<string, DishRowDb[]>()
    for (const menu of menus) {
      map.set(
        menu.id,
        sortDishes(dishes.filter((dish) => dish.menu_id === menu.id)),
      )
    }
    return map
  }, [menus, dishes])

  const assignedByMenu = useMemo(() => {
    const map = new Map<string, number>()
    for (const guest of guests) {
      if (!guest.menu_id) continue
      map.set(guest.menu_id, (map.get(guest.menu_id) ?? 0) + 1)
    }
    return map
  }, [guests])

  const editingMenu =
    menuForm?.mode === 'edit' ? (menus.find((menu) => menu.id === menuForm.id) ?? null) : null
  const editingDish =
    dishForm?.mode === 'edit' ? (dishes.find((dish) => dish.id === dishForm.id) ?? null) : null

  const menuFormMode: 'create' | 'edit' | null = menuForm
    ? menuForm.mode === 'create'
      ? 'create'
      : editingMenu
        ? 'edit'
        : null
    : null
  const dishFormMode: 'create' | 'edit' | null = dishForm
    ? dishForm.mode === 'create'
      ? 'create'
      : editingDish
        ? 'edit'
        : null
    : null

  const menuFormValues = useMemo(
    () => (menuFormMode === 'edit' && editingMenu ? menuToFormValues(editingMenu) : EMPTY_MENU_FORM),
    [menuFormMode, editingMenu],
  )
  const dishFormValues = useMemo<DishFormValues>(() => {
    if (dishFormMode === 'edit' && editingDish) return dishToFormValues(editingDish)
    if (dishForm?.mode === 'create') return emptyDishForm(dishForm.menuId)
    return emptyDishForm(sortedMenus[0]?.id ?? '')
  }, [dishFormMode, editingDish, dishForm, sortedMenus])

  const menuFormKey =
    menuFormMode === 'create'
      ? 'menu-new'
      : menuFormMode === 'edit' && editingMenu
        ? `menu-${editingMenu.id}`
        : null
  const dishFormKey =
    dishFormMode === 'create'
      ? `dish-new-${dishForm?.mode === 'create' ? dishForm.menuId : ''}`
      : dishFormMode === 'edit' && editingDish
        ? `dish-${editingDish.id}`
        : null
  const activeFormKey = menuFormKey ?? dishFormKey

  useEffect(() => {
    if (!activeFormKey) return
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    formRef.current?.scrollIntoView({
      behavior: reduceMotion ? 'auto' : 'smooth',
      block: 'start',
    })
  }, [activeFormKey])

  function openCreateMenu() {
    setBanner(null)
    setDishForm(null)
    setMenuForm({ mode: 'create' })
  }

  function openEditMenu(menu: MenuRowDb) {
    setBanner(null)
    setDishForm(null)
    setMenuForm({ mode: 'edit', id: menu.id })
  }

  function openCreateDish(menuId: string) {
    setBanner(null)
    setMenuForm(null)
    setDishForm({ mode: 'create', menuId })
  }

  function openEditDish(dish: DishRowDb) {
    setBanner(null)
    setMenuForm(null)
    setDishForm({ mode: 'edit', id: dish.id })
  }

  async function saveMenu(values: MenuFormValues): Promise<SaveResult> {
    if (!supabase) return { ok: false, message: copy.errors.generic }
    const payload = toMenuDbPayload(values)
    const current = menuFormMode === 'edit' ? editingMenu : null
    const result = current
      ? await supabase.from('menus').update(payload).eq('id', current.id)
      : await supabase
          .from('menus')
          .insert({ ...payload, position: nextPosition(menus) })

    if (result.error) {
      return {
        ok: false,
        message:
          result.error.code === '23505'
            ? copy.errors.menuNameDuplicate
            : copy.errors.generic,
      }
    }

    await onRefresh()
    setBanner({
      kind: 'success',
      text: current ? copy.updatedMenuMessage : copy.createdMenuMessage,
    })
    setMenuForm(null)
    return { ok: true }
  }

  async function saveDish(values: DishFormValues): Promise<SaveResult> {
    if (!supabase) return { ok: false, message: copy.errors.generic }
    const payload = toDishDbPayload(values)
    const current = dishFormMode === 'edit' ? editingDish : null

    const result = current
      ? await supabase
          .from('dishes')
          .update(
            current.menu_id !== payload.menu_id
              ? {
                  ...payload,
                  position: nextPosition(
                    dishes.filter((dish) => dish.menu_id === payload.menu_id),
                  ),
                }
              : payload,
          )
          .eq('id', current.id)
      : await supabase.from('dishes').insert({
          ...payload,
          position: nextPosition(dishes.filter((dish) => dish.menu_id === payload.menu_id)),
        })

    if (result.error) return { ok: false, message: copy.errors.generic }

    await onRefresh()
    setBanner({
      kind: 'success',
      text: current ? copy.updatedDishMessage : copy.createdDishMessage,
    })
    setDishForm(null)
    return { ok: true }
  }

  async function moveMenu(id: string, direction: -1 | 1) {
    if (!supabase || ordering) return
    const { changes } = reorderItem(sortedMenus, id, direction)
    if (changes.length === 0) return

    setOrdering(true)
    setBanner(null)
    try {
      for (const change of changes) {
        const { error } = await supabase
          .from('menus')
          .update({ position: change.position })
          .eq('id', change.id)
        if (error) throw error
      }
      await onRefresh()
    } catch {
      setBanner({ kind: 'error', text: copy.actionError })
    } finally {
      setOrdering(false)
    }
  }

  async function moveDish(menuId: string, id: string, direction: -1 | 1) {
    if (!supabase || ordering) return
    const menuDishes = dishesByMenu.get(menuId) ?? []
    const { changes } = reorderItem(menuDishes, id, direction)
    if (changes.length === 0) return

    setOrdering(true)
    setBanner(null)
    try {
      for (const change of changes) {
        const { error } = await supabase
          .from('dishes')
          .update({ position: change.position })
          .eq('id', change.id)
        if (error) throw error
      }
      await onRefresh()
    } catch {
      setBanner({ kind: 'error', text: copy.actionError })
    } finally {
      setOrdering(false)
    }
  }

  async function handleConfirmAction() {
    if (!confirmAction || !supabase || actionBusy) return
    setActionBusy(true)
    setBanner(null)

    try {
      if (confirmAction.type === 'menu') {
        const menu = confirmAction.menu
        const { error } = await supabase.from('menus').delete().eq('id', menu.id)
        if (error) throw error
        if (menuForm?.mode === 'edit' && menuForm.id === menu.id) setMenuForm(null)
        if (dishForm?.mode === 'create' && dishForm.menuId === menu.id) setDishForm(null)
        if (dishForm?.mode === 'edit' && editingDish?.menu_id === menu.id) setDishForm(null)
        await onRefresh()
        setBanner({ kind: 'success', text: copy.deletedMenuMessage })
      } else {
        const dish = confirmAction.dish
        const { error } = await supabase.from('dishes').delete().eq('id', dish.id)
        if (error) throw error
        if (dishForm?.mode === 'edit' && dishForm.id === dish.id) setDishForm(null)
        await onRefresh()
        setBanner({ kind: 'success', text: copy.deletedDishMessage })
      }
    } catch {
      setBanner({ kind: 'error', text: copy.actionError })
    } finally {
      setActionBusy(false)
      setConfirmAction(null)
    }
  }

  const confirmMessage = (() => {
    if (!confirmAction) return ''
    if (confirmAction.type === 'dish') {
      return formatTemplate(copy.deleteDishConfirm, { nombre: confirmAction.dish.name })
    }
    const assigned = assignedByMenu.get(confirmAction.menu.id) ?? 0
    return formatTemplate(
      assigned > 0 ? copy.deleteMenuWithGuestsConfirm : copy.deleteMenuConfirm,
      { nombre: confirmAction.menu.name },
    )
  })()

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-medium leading-tight text-ink sm:text-4xl">
            {copy.title}
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{copy.description}</p>
        </div>
        <button type="button" className="btn btn-primary min-h-11" onClick={openCreateMenu}>
          <Plus className="size-4" aria-hidden />
          {copy.addMenuLabel}
        </button>
      </div>

      {banner ? (
        <div
          role={banner.kind === 'error' ? 'alert' : 'status'}
          className={cn(
            'flex items-start gap-2.5 rounded-field border px-4 py-3 text-sm leading-relaxed',
            banner.kind === 'success'
              ? 'border-success/25 bg-success-soft text-ink'
              : 'border-danger/25 bg-danger-soft text-danger',
          )}
        >
          {banner.kind === 'success' ? (
            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
          ) : (
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          )}
          <p>{banner.text}</p>
        </div>
      ) : null}

      {menuFormMode ? (
        <div ref={formRef} className="scroll-mt-28">
          <MenuForm
            key={menuFormKey ?? 'menu-new'}
            mode={menuFormMode}
            initialValues={menuFormValues}
            onSubmit={saveMenu}
            onCancel={() => setMenuForm(null)}
          />
        </div>
      ) : null}

      {sortedMenus.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 px-6 py-10 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-accent-soft text-accent-strong">
            <ChefHat className="size-5" strokeWidth={1.6} aria-hidden />
          </span>
          <h3 className="font-display text-2xl font-medium text-ink">{copy.emptyTitle}</h3>
          <p className="max-w-md text-sm leading-relaxed text-ink-soft">{copy.emptyMessage}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {sortedMenus.map((menu, menuIndex) => {
            const menuDishes = dishesByMenu.get(menu.id) ?? []
            const assigned = assignedByMenu.get(menu.id) ?? 0
            const dishFormForThisMenu =
              dishForm?.mode === 'create'
                ? dishForm.menuId === menu.id
                : dishForm?.mode === 'edit' && editingDish?.menu_id === menu.id
            const headingId = `admin-menu-${menu.id}`

            return (
              <section key={menu.id} className="card p-4 sm:p-5" aria-labelledby={headingId}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3
                        id={headingId}
                        className="font-display text-2xl font-medium leading-tight text-ink"
                      >
                        {menu.name}
                      </h3>
                      <span className="rounded-full bg-surface-muted px-2.5 py-1 text-[0.68rem] text-ink-soft">
                        {formatTemplate(
                          menuDishes.length === 1 ? copy.dishCountSingular : copy.dishCountPlural,
                          { count: menuDishes.length },
                        )}
                      </span>
                      {assigned > 0 ? (
                        <span className="rounded-full bg-accent-soft px-2.5 py-1 text-[0.68rem] font-medium text-accent-strong">
                          {formatTemplate(
                            assigned === 1
                              ? copy.menuGuestCountSingular
                              : copy.menuGuestCountPlural,
                            { count: assigned },
                          )}
                        </span>
                      ) : null}
                    </div>
                    {menu.description ? (
                      <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">
                        {menu.description}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                    <IconAction
                      icon={ArrowUp}
                      label={copy.moveUpLabel}
                      onClick={() => void moveMenu(menu.id, -1)}
                      disabled={menuIndex === 0 || ordering}
                    />
                    <IconAction
                      icon={ArrowDown}
                      label={copy.moveDownLabel}
                      onClick={() => void moveMenu(menu.id, 1)}
                      disabled={menuIndex === sortedMenus.length - 1 || ordering}
                    />
                    <IconAction
                      icon={Pencil}
                      label={copy.editMenuLabel}
                      onClick={() => openEditMenu(menu)}
                    />
                    <IconAction
                      icon={Trash2}
                      label={copy.deleteMenuLabel}
                      onClick={() => {
                        setBanner(null)
                        setConfirmAction({ type: 'menu', menu })
                      }}
                      tone="danger"
                    />
                  </div>
                </div>

                <div className="mt-4 border-t border-line pt-4">
                  {menuDishes.length === 0 ? (
                    <p className="rounded-field border border-dashed border-line-strong bg-bg/60 px-4 py-3 text-xs leading-relaxed text-ink-soft">
                      {copy.noDishes}
                    </p>
                  ) : (
                    <ul className="space-y-2.5">
                      {menuDishes.map((dish, dishIndex) => {
                        const allergens = normalizeAllergens(dish.allergens)
                        return (
                          <li
                            key={dish.id}
                            className="rounded-field border border-line bg-bg/50 p-3.5 sm:p-4"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                {dish.category ? (
                                  <p className="text-[0.65rem] font-medium uppercase tracking-[0.16em] text-gold">
                                    {dish.category}
                                  </p>
                                ) : null}
                                <p className="mt-0.5 text-sm font-medium leading-snug text-ink">
                                  {dish.name}
                                </p>
                                {dish.description ? (
                                  <p className="mt-1 text-xs leading-relaxed text-ink-soft">
                                    {dish.description}
                                  </p>
                                ) : null}
                                <AllergenList codes={allergens} className="mt-2.5" />
                              </div>

                              <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
                                <IconAction
                                  icon={ArrowUp}
                                  label={copy.moveUpLabel}
                                  onClick={() => void moveDish(menu.id, dish.id, -1)}
                                  disabled={dishIndex === 0 || ordering}
                                />
                                <IconAction
                                  icon={ArrowDown}
                                  label={copy.moveDownLabel}
                                  onClick={() => void moveDish(menu.id, dish.id, 1)}
                                  disabled={dishIndex === menuDishes.length - 1 || ordering}
                                />
                                <IconAction
                                  icon={Pencil}
                                  label={copy.editDishLabel}
                                  onClick={() => openEditDish(dish)}
                                />
                                <IconAction
                                  icon={Trash2}
                                  label={copy.deleteDishLabel}
                                  onClick={() => {
                                    setBanner(null)
                                    setConfirmAction({ type: 'dish', dish })
                                  }}
                                  tone="danger"
                                />
                              </div>
                            </div>
                          </li>
                        )
                      })}
                    </ul>
                  )}

                  <button
                    type="button"
                    className="btn btn-secondary mt-4 min-h-10 px-4 py-2 text-xs"
                    onClick={() => openCreateDish(menu.id)}
                  >
                    <Plus className="size-3.5" aria-hidden />
                    {copy.addDishLabel}
                  </button>
                </div>

                {dishFormForThisMenu && dishFormMode ? (
                  <div ref={formRef} className="mt-4 scroll-mt-28">
                    <DishForm
                      key={dishFormKey ?? 'dish-new'}
                      mode={dishFormMode}
                      menus={menus}
                      initialValues={dishFormValues}
                      onSubmit={saveDish}
                      onCancel={() => setDishForm(null)}
                    />
                  </div>
                ) : null}
              </section>
            )
          })}
        </div>
      )}

      {confirmAction ? (
        <ConfirmBar
          message={confirmMessage}
          busy={actionBusy}
          onConfirm={() => void handleConfirmAction()}
          onCancel={() => setConfirmAction(null)}
        />
      ) : null}
    </div>
  )
}
