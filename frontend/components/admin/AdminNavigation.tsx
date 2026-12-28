"use client";

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAdminRole } from './AdminAccess';
import { AdminPermission, canManage, sectionPermission } from './permissions';

interface NavLinkItem {
  path: string;
  permission: AdminPermission;
  label: string;
  exact?: boolean;
}

interface NavGroup {
  id: string;
  title: string;
  items: NavLinkItem[];
}

export function AdminNavigation({ lang }: { lang: string }) {
  const role = useAdminRole();
  const pathname = usePathname() || '';
  const fa = lang === 'fa';
  const [mobileOpen, setMobileOpen] = useState(false);

  const groups: NavGroup[] = [
    {
      id: 'catalog',
      title: fa ? 'کاتالوگ و موجودی' : 'Catalog',
      items: [
        { path: '', permission: 'catalog', label: fa ? 'محصولات' : 'Products', exact: true },
        { path: '/watches/new', permission: 'catalog', label: fa ? 'محصول جدید' : 'New product' },
        { path: '/import', permission: 'catalog', label: fa ? 'ورود گروهی' : 'Bulk import' },
        { path: '/prices', permission: 'catalog', label: fa ? 'پیگیری قیمت' : 'Price tracking' },
        { path: '/demand', permission: 'catalog', label: fa ? 'تقاضا و تامین اورجینال' : 'Original Demand' },
        { path: '/marketing', permission: 'catalog', label: fa ? 'هوش بازاریابی و رقبا' : 'Marketing & Competitors' },
      ],
    },
    {
      id: 'sales',
      title: fa ? 'فروش و مشتریان' : 'Sales',
      items: [
        { path: '/orders', permission: 'orders', label: fa ? 'سفارش‌ها' : 'Orders' },
        { path: '/sales', permission: 'orders', label: fa ? 'گزارش فروش' : 'Sales' },
        { path: '/analytics', permission: 'orders', label: fa ? 'آمار بازدید و آنالیتیکس' : 'Visitor Analytics' },
        { path: '/requests', permission: 'orders', label: fa ? 'درخواست‌ها' : 'Inquiries' },
      ],
    },
    {
      id: 'system',
      title: fa ? 'فروشگاه و سیستم' : 'Store & System',
      items: [
        { path: '/blog', permission: 'blog', label: fa ? 'مجله' : 'Blog' },
        { path: '/discounts', permission: 'settings', label: fa ? 'کدهای تخفیف' : 'Coupons' },
        { path: '/settings', permission: 'settings', label: fa ? 'تنظیمات' : 'Settings' },
        { path: '/integrations', permission: 'settings', label: fa ? 'اتصال‌ها' : 'Integrations', exact: true },
        { path: '/integrations/basalam', permission: 'settings', label: fa ? 'باسلام' : 'Basalam' },
        { path: '/roles', permission: 'roles', label: fa ? 'نقش‌های کارکنان' : 'Staff roles' },
        { path: '/agent-keys', permission: 'roles', label: fa ? 'کلیدهای ایجنت AI' : 'AI Agent Keys' },
      ],
    },
  ];

  const visibleGroups = groups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => canManage(role, item.permission)),
    }))
    .filter((group) => group.items.length > 0);

  const isActive = (item: NavLinkItem) => {
    const href = `/${lang}/admin${item.path}`;
    const normalizedPath = pathname.replace(/\/$/, '');
    const normalizedHref = href.replace(/\/$/, '');
    if (item.exact) return normalizedPath === normalizedHref;
    return normalizedPath === normalizedHref || normalizedPath.startsWith(`${normalizedHref}/`);
  };

  return (
    <div>
      <button
        type="button"
        onClick={() => setMobileOpen((prev) => !prev)}
        aria-expanded={mobileOpen}
        className="md:hidden w-full flex items-center justify-between text-xs font-medium text-gray-200 border border-white/15 rounded px-3 py-2.5"
      >
        <span>{fa ? 'منوی مدیریت' : 'Admin menu'}</span>
        <span>{mobileOpen ? '▲' : '▼'}</span>
      </button>

      <nav
        aria-label={fa ? 'منوی مدیریت' : 'Admin navigation'}
        className={`${mobileOpen ? 'flex' : 'hidden'} md:flex flex-col gap-5 mt-4 md:mt-0`}
      >
        {visibleGroups.map((group) => (
          <div key={group.id} className="space-y-1">
            <p className="px-2.5 pb-1 text-[11px] font-medium text-gray-400">
              {group.title}
            </p>
            <div className="flex flex-col gap-0.5">
              {group.items.map((link) => {
                const active = isActive(link);
                return (
                  <Link
                    key={link.path}
                    href={`/${lang}/admin${link.path}`}
                    onClick={() => setMobileOpen(false)}
                    className={`text-sm px-2.5 py-2 rounded transition-colors ${
                      active
                        ? 'bg-white/10 text-white font-semibold border-s-2 border-ariwatch-red'
                        : 'text-gray-300 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}

        <div className="pt-3 border-t border-white/10">
          <Link
            href={`/${lang}`}
            className="block text-xs text-gray-400 hover:text-white px-2.5 py-2 transition-colors"
          >
            {fa ? 'بازگشت به فروشگاه ←' : '← Back to the store'}
          </Link>
        </div>
      </nav>
    </div>
  );
}

export function AdminSection({ children, lang }: { children: React.ReactNode; lang: string }) {
  const role = useAdminRole();
  const path = usePathname();
  return canManage(role, sectionPermission(path)) ? (
    children
  ) : (
    <p role="alert" className="border bg-white p-6">
      {lang === 'fa'
        ? 'نقش شما به این بخش دسترسی ندارد. یک بخش مجاز از منو انتخاب کنید.'
        : 'Your role cannot access this section. Choose an available section from the menu.'}
    </p>
  );
}
