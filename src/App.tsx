import { BrowserRouter } from 'react-router-dom';
import { AppRoutes } from './router';
import { useUserPreferencesSync } from './hooks/useUserPreferencesSync';

const AppInner = () => {
  useUserPreferencesSync();
  return <AppRoutes />;
};

const App = () => (
  <BrowserRouter>
    <AppInner />
  </BrowserRouter>
);

export default App;
