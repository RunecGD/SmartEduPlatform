import { Button } from '@/components/ui/button';
import { useAuth } from '../context/AuthContext';
import { NotificationList } from '../components/NotificationList';
import { PageHeading, dateLabel } from '../components/Page';
import { Unavailable } from '../components/Feedback';
const roleNames={STUDENT:'Студент',TEACHER:'Преподаватель',METHODIST:'Куратор',ADMIN:'Администратор'};
export function ProfilePage() {
  const {user, signOut} = useAuth();
  return <>
    <PageHeading eyebrow="АККАУНТ" title="Мой профиль"/>
    {user ? <div className="account-profile">
      <section className="profile-identity">
        <span className="profile-monogram" aria-hidden="true">{user.fullName?.trim().slice(0,1)}</span>
        <h2>{user.fullName}</h2>
        <p>{roleNames[user.role]}</p>
      </section>
      <section className="account-record">
        <h2>Данные аккаунта</h2>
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
export function NotificationsPage(){const {user}=useAuth();return <><PageHeading eyebrow="СОБЫТИЯ" title="Уведомления" description="Новости ваших курсов и обсуждений."/>{user ? <NotificationList userId={user.id}/> : <Unavailable title="Уведомления пока недоступны" message="Чтобы загрузить уведомления, нужен профиль текущего пользователя."/>}</>;}
