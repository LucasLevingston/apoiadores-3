import React, { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';

const PasswordRedirect = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { needsPasswordChange, isAuthenticated } = useAuthStore();

  useEffect(() => {
    // Se o usuário está autenticado, precisa alterar a senha e não está na página de alteração
    if (isAuthenticated && needsPasswordChange && location.pathname !== '/alterar-senha') {
      console.log('🔄 Redirecionando para alteração de senha obrigatória');
      navigate('/alterar-senha', { 
        replace: true,
        state: { 
          from: location.pathname,
          mandatory: true 
        }
      });
    }
  }, [isAuthenticated, needsPasswordChange, location.pathname, navigate]);

  // Se precisa alterar senha e não está na página correta, não renderiza o conteúdo
  if (isAuthenticated && needsPasswordChange && location.pathname !== '/alterar-senha') {
    return null;
  }

  return children;
};

export default PasswordRedirect;