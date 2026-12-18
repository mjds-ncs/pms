import Sidebar from './Sidebar';
import Header from './Header';

export default function AppShell({ active, title, subtitle, actions, children }) {
  return (
    <div className="layout">
      <Sidebar active={active} />
      <main className="main">
        <Header title={title} subtitle={subtitle} actions={actions} />
        {children}
      </main>
    </div>
  );
}
