import React from 'react';
import { Navigate } from 'react-router-dom';
import { Box, Typography, Paper } from '@mui/material';
import { useAuthStore } from '../../stores/authStore';

function ProtectedRoute({ children, requiredRole = null }) {
  const { isAuthenticated, hasPermission } = useAuthStore();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (requiredRole && !hasPermission(requiredRole)) {
    return (
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          minHeight: '60vh',
        }}
      >
        <Paper
          sx={{
            p: 4,
            textAlign: 'center',
            maxWidth: 400,
          }}
        >
          <Typography variant="h5" color="error" gutterBottom>
            Acesso Negado
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Você não tem permissão para acessar esta página.
          </Typography>
        </Paper>
      </Box>
    );
  }

  return children;
}

export default ProtectedRoute;