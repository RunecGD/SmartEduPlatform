import { Link, Outlet, useLocation } from 'react-router-dom';
import { BookOpen, Code2, LogOut, Bell, UserRound, ChartNoAxesColumnIncreasing, GraduationCap, Users, Settings } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Brand } from './Brand';
import { ThemeToggle } from './ThemeToggle';
import { useNotifications } from '../hooks/useApi';
import { useNotificationRealtime } from '../hooks/useRealtime';
import { useAuth } from '../context/AuthContext';
function Navigation() {
 const {pathname}=useLocation();const {signOut,user}=useAuth();
 useNotificationRealtime(user?.id ?? 0);
 const notifications=useNotifications(user?.id ?? 0);
 const unread=notifications.data?.filter(n=>!n.read).length ?? 0;
 const links=[{to:'/courses',label:'Каталог курсов',Icon:BookOpen},{to:'/code',label:'Практика кода',Icon:Code2}];
 if(user?.role==='STUDENT') links.unshift({to:'/student/progress',label:'Моё обучение',Icon:ChartNoAxesColumnIncreasing});
 if(user?.role==='TEACHER') links.push({to:'/teacher/courses',label:'Мои курсы',Icon:GraduationCap});
 if(user?.role==='METHODIST') links.push({to:'/groups',label:'Мои группы',Icon:Users});
 if(user?.role==='ADMIN') links.push({to:'/admin',label:'Управление',Icon:Settings},{to:'/groups',label:'Учебные группы',Icon:Users});
 if(user)links.push({to:'/notifications',label:'Уведомления',Icon:Bell});
 links.push({to:'/profile',label:'Профиль',Icon:UserRound});
 return <header className="campus-header"><Brand/><nav aria-label="Разделы платформы">{links.map(({to,label,Icon})=><Link key={to} to={to} aria-current={pathname===to || pathname.startsWith(to+'/')?'page':undefined}><Icon size={16}/>{label}{to==='/notifications' && unread>0 && <strong>{unread}</strong>}</Link>)}</nav><div className="campus-account"><ThemeToggle/><Button variant="ghost" size="icon" aria-label="Выйти из аккаунта" onClick={signOut}><LogOut/></Button></div></header>;
}
export function Layout(){return <><Navigation/><main className="workspace-content"><Outlet/></main></>;}
