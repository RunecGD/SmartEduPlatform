import { Avatar, Cover } from '../components/Identity';
import { roleNames } from '../types/management';
import { Button } from '@/components/ui/button';
import { useAuth } from '../context/AuthContext';
import { NotificationList } from '../components/NotificationList';
import { PageHeading, dateLabel } from '../components/Page';
import { Unavailable } from '../components/Feedback';

export function ProfilePage() {
  const {user, signOut} = useAuth();
  return <>
    <PageHeading title="Мой профиль"/>
    {user ? <div className="account-profile">
      <Cover/>
      <section className="profile-identity">
        <Avatar name={user.fullName}/>
        <h2>{user.fullName}</h2>
        <p>{roleNames[user.role]}</p>
      </section>
      <section className="account-record">
        <dl>
          <div><dt>Электронная почта</dt><dd>{user.email}</dd></div>
          <div><dt>Статус</dt><dd>{user.isEnabled == null ? 'Не указан' : user.isEnabled ? 'Активен' : 'Отключён'}</dd></div>
          <div><dt>Дата регистрации</dt><dd>{dateLabel(user.createdAt)}</dd></div>
          <div><dt>Последнее обновление</dt><dd>{dateLabel(user.updatedAt)}</dd></div>
        </dl>
      </section>
    </div> : <Unavailable title="Профиль недоступен" message="Сервер не передал данные вашего профиля."/>}
    <footer className="profile-session"><Button variant="outline" onClick={signOut}>Выйти из аккаунта</Button></footer>
  </>;
}
export function NotificationsPage(){const {user}=useAuth();return <><PageHeading title="Уведомления"/>{user ? <NotificationList userId={user.id}/> : <Unavailable title="Уведомления пока недоступны" message="Чтобы загрузить уведомления, нужен профиль текущего пользователя."/>}</>;}
