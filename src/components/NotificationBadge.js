import React, { useState, useEffect } from 'react';
import { Badge } from '@mui/material';
import { authService } from '../services/authService';
import { useAuthStore } from '../stores/authStore';

const NotificationBadge = ({ children }) => {
  const [pendingCount, setPendingCount] = useState(0);
  const { user, isAuthenticated } = useAuthStore();

  useEffect(() => {
    const fetchPendingCount = async () => {
      if (!isAuthenticated || !user) return;

      // Verificar se o usuário pode aprovar solicitações
      const canApprove = ['principal', 'coordenador_geral', 'coordenador_regional', 'lider'].includes(user.role);
      
      if (!canApprove) {
        setPendingCount(0);
        return;
      }

      try {
        const requests = await authService.getPendingRequests(user.id);
        setPendingCount(requests.length);
      } catch (error) {
        console.error('Erro ao buscar solicitações pendentes:', error);
        setPendingCount(0);
      }
    };

    fetchPendingCount();

    // Atualizar a cada 30 segundos
    const interval = setInterval(fetchPendingCount, 30000);

    return () => clearInterval(interval);
  }, [isAuthenticated, user]);

  if (pendingCount === 0) {
    return children;
  }

  return (
    <Badge 
      badgeContent={pendingCount} 
      color="error"
      max={99}
      sx={{
        '& .MuiBadge-badge': {
          fontSize: '0.75rem',
          height: 20,
          minWidth: 20
        }
      }}
    >
      {children}
    </Badge>
  );
};

export default NotificationBadge;