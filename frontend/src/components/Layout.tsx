import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { BookOpen, LibraryBig, SquareTerminal, LogOut, Bell, UserRound, ChevronDown, GraduationCap, Users, Settings2 } from 'lucide-react';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { Brand } from './Brand';
import { Avatar } from './Identity';
import { ThemeToggle } from './ThemeToggle';
import { useNotifications } from '../hooks/useApi';
import { useNotificationRealtime } from '../hooks/useRealtime';
import { useAuth } from '../context/AuthContext';
import { roleNames } from '../types/management';

function Navigation() {
  const {signOut, user} = useAuth();
  useNotificationRealtime(user?.id ?? 0);
  const notifications = useNotifications(user?.id ?? 0);
  const unread = notifications.data?.filter(item => !item.read).length ?? 0;
  const links = [
    {to:'/courses', label:'Каталог курсов', Icon:LibraryBig},
    {to:'/code', label:'Практика кода', Icon:SquareTerminal}
  ];
  switch (user?.role) {
    case 'STUDENT':
      links.unshift({to:'/student/progress', label:'Моё обучение', Icon:BookOpen});
      break;
    case 'TEACHER':
      links.push({to:'/teacher/courses', label:'Мои курсы', Icon:GraduationCap});
      break;
    case 'METHODIST':
      links.push({to:'/groups', label:'Мои группы', Icon:Users});
      break;
    case 'ADMIN':
      links.push({to:'/admin', label:'Управление', Icon:Settings2}, {to:'/groups', label:'Учебные группы', Icon:Users});
  }
  return <header className="campus-header">
    <Brand/>
    <nav aria-label="Разделы платформы">
      {links.map(({to,label,Icon}) => <NavLink key={to} to={to} aria-label={label}>
        <Icon size={18}/><span>{label}</span>
      </NavLink>)}
    </nav>
    <div className="campus-account">
      <ThemeToggle/>
      {user && <NavLink className="bell" to="/notifications" aria-label={'Уведомления, непрочитанных ' + unread}>
        <Bell size={21}/>{unread > 0 && <span title={String(unread)}/>}
      </NavLink>}
      <DropdownMenu>
        <DropdownMenuTrigger className="identity" aria-label="Меню профиля">
          <Avatar name={user?.fullName || 'П'}/>
          <span>{user?.fullName || 'Профиль'}<small>{user && roleNames[user.role]}</small></span>
          <ChevronDown size={16}/>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" sideOffset={12} className="w-48">
          <DropdownMenuItem asChild><Link to="/profile"><UserRound/>Профиль</Link></DropdownMenuItem>
          <DropdownMenuItem onSelect={signOut}><LogOut/>Выйти из аккаунта</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  </header>;
}

export function Layout() {
  const {pathname} = useLocation();
  const narrow = /^\/(profile|notifications|topics|exams|teacher\/courses\/create|courses\/\d+\/forum)\b/.test(pathname);
  return <><Navigation/><main className={narrow ? 'workspace-content narrow' : 'workspace-content'}><Outlet/></main></>;
}
