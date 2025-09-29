import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import { CssBaseline, CircularProgress, Box } from '@mui/material';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';

import theme from './theme';
import Layout from './components/Layout/Layout';
import Login from './pages/Login/Login';
import Register from './pages/Login/Register';
import Dashboard from './pages/Dashboard/Dashboard';
import Supporters from './pages/Supporters/Supporters';
import SupporterForm from './pages/Supporters/SupporterForm';
import Hierarchy from './pages/Hierarchy/Hierarchy';
import Reports from './pages/Reports/Reports';
import Maps from './pages/Maps/Maps';
import Agenda from './pages/Agenda/Agenda';
import Users from './pages/Users/Users';
import LGPDAcceptance from './pages/LGPD/LGPDAcceptance';
import LGPDAdmin from './pages/LGPD/LGPDAdmin';
import EventConfirmation from './pages/EventConfirmation/EventConfirmation';
import PresenceConfirmation from './pages/PresenceConfirmation/PresenceConfirmation';
import PresenceReport from './pages/PresenceReport/PresenceReport';
import PendingRequests from './pages/PendingRequests/PendingRequests';
import ChangePassword from './pages/ChangePassword/ChangePassword';
import PasswordRedirect from './components/PasswordRedirect';
import { useAuthStore } from './stores/authStore';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

// Componente para rotas protegidas
const ProtectedRoute = ({ children, requiredRole, requiredRoles }) => {
  const { isAuthenticated, user } = useAuthStore();
  
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  
  // Se não há restrição de role, apenas verifica autenticação
  if (!requiredRole && !requiredRoles) {
    return children;
  }
  
  // Verifica role única
  if (requiredRole && user?.role !== requiredRole) {
    return <Navigate to="/dashboard" replace />;
  }
  
  // Verifica múltiplas roles
  if (requiredRoles && !requiredRoles.includes(user?.role)) {
    return <Navigate to="/dashboard" replace />;
  }
  
  return children;
};

// Componente para inicialização da aplicação
const AppInitializer = ({ children }) => {
  const { initialize, isLoading, validateSession, isAuthenticated, logout } = useAuthStore();
  
  useEffect(() => {
    initialize();
  }, [initialize]);

  // Verificação periódica de sessão para usuários autenticados
  useEffect(() => {
    if (!isAuthenticated) {
      console.log('🚫 [APP] Usuário não autenticado, pulando verificação periódica');
      return;
    }

    console.log('⏰ [APP] Configurando verificação periódica de sessão...');

    const checkSession = async () => {
      console.log('🔍 [APP] Executando verificação periódica de sessão...');
      try {
        const result = await validateSession();
        console.log('✅ [APP] Verificação periódica bem-sucedida');
      } catch (error) {
        console.log('🚫 [APP] Sessão inválida detectada na verificação periódica, fazendo logout automático');
        console.log('💥 [APP] Erro:', error.message);
        logout();
      }
    };

    // Verificar imediatamente
    console.log('🚀 [APP] Executando primeira verificação imediata...');
    checkSession();

    // Verificar a cada 30 segundos
    console.log('⏱️ [APP] Configurando intervalo de 30 segundos...');
    const interval = setInterval(() => {
      console.log('⏰ [APP] Intervalo disparado - executando verificação...');
      checkSession();
    }, 30000);

    return () => {
      console.log('🛑 [APP] Limpando intervalo de verificação periódica');
      clearInterval(interval);
    };
  }, [isAuthenticated, validateSession, logout]);
  
  if (isLoading) {
    return (
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        minHeight="100vh"
      >
        <CircularProgress />
      </Box>
    );
  }
  
  return children;
};

function AppContent() {
  const { isAuthenticated } = useAuthStore();

  if (!isAuthenticated) {
    return (
      <Routes>
        <Route path="/lgpd/:token" element={<LGPDAcceptance />} />
        <Route path="/confirmar-evento/:eventId" element={<EventConfirmation />} />
        <Route path="/confirmar-presenca/:eventId" element={<PresenceConfirmation />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  return (
    <Box sx={{ display: 'flex' }}>
      <PasswordRedirect>
        <Layout>
          <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route 
            path="/dashboard" 
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/apoiadores" 
            element={
              <ProtectedRoute>
                <Supporters />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/apoiadores/novo" 
            element={
              <ProtectedRoute>
                <SupporterForm />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/apoiadores/editar/:id" 
            element={
              <ProtectedRoute>
                <SupporterForm />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/hierarquia" 
            element={
              <ProtectedRoute>
                <Hierarchy />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/relatorios" 
            element={
              <ProtectedRoute>
                <Reports />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/mapas" 
            element={
              <ProtectedRoute>
                <Maps />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/agenda" 
            element={
              <ProtectedRoute>
                <Agenda />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/presencas" 
            element={
              <ProtectedRoute>
                <PresenceReport />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/lgpd-admin" 
            element={
              <ProtectedRoute requiredRoles={['admin', 'principal', 'coordenador_geral', 'coordenador_regional', 'lider']}>
                <LGPDAdmin />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/usuarios" 
            element={
              <ProtectedRoute requiredRoles={['admin', 'principal', 'coordenador_geral']}>
                <Users />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/solicitacoes-pendentes" 
            element={
              <ProtectedRoute requiredRoles={['principal', 'coordenador_geral', 'coordenador_regional', 'lider']}>
                <PendingRequests />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/alterar-senha" 
            element={
              <ProtectedRoute>
                <ChangePassword />
              </ProtectedRoute>
            } 
          />
          <Route path="/lgpd/:token" element={<LGPDAcceptance />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </Layout>
      </PasswordRedirect>
    </Box>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <Router>
          <AppInitializer>
            <AppContent />
          </AppInitializer>
        </Router>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: '#363636',
              color: '#fff',
            },
          }}
        />
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;