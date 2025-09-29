import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Box,
  Card,
  CardContent,
  TextField,
  Button,
  Typography,
  Alert,
  Container,
  InputAdornment,
  IconButton,
  Divider,
  Link as MuiLink,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions
} from '@mui/material';
import {
  Visibility,
  VisibilityOff,
  Email,
  Lock,
  Person,
  ContentCopy,
  PersonAdd
} from '@mui/icons-material';
import { useAuthStore } from '../../stores/authStore';
import emailService from '../../services/emailService';

const Login = () => {
  const navigate = useNavigate();
  const { 
    login, 
    isLoading, 
    error, 
    clearError, 
    isAuthenticated 
  } = useAuthStore();
  
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [validationErrors, setValidationErrors] = useState({});
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [forgotPasswordEmail, setForgotPasswordEmail] = useState('');
  const [forgotPasswordLoading, setForgotPasswordLoading] = useState(false);
  const [forgotPasswordMessage, setForgotPasswordMessage] = useState('');

  // Credenciais de teste para diferentes tipos de usuários
  const testCredentials = [
    {
      name: 'Administrador',
      email: 'admin@sistema.com',
      password: 'admin123',
      role: 'Admin',
      color: 'error'
    },
    {
      name: 'João Principal',
      email: 'principal@sistema.com',
      password: 'principal123',
      role: 'Principal',
      color: 'primary'
    },
    {
      name: 'Maria Coord. Geral',
      email: 'coord.geral@sistema.com',
      password: 'coord123',
      role: 'Coord. Geral',
      color: 'secondary'
    },
    {
      name: 'Pedro Coord. Regional',
      email: 'coord.regional@sistema.com',
      password: 'regional123',
      role: 'Coord. Regional',
      color: 'info'
    },
    {
      name: 'Ana Líder',
      email: 'lider@sistema.com',
      password: 'lider123',
      role: 'Líder',
      color: 'success'
    }
  ];

  // Redirecionar se já estiver autenticado
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard');
    }
  }, [isAuthenticated, navigate]);

  const validateForm = () => {
    const errors = {};
    
    if (!formData.email) {
      errors.email = 'Email é obrigatório';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      errors.email = 'Email inválido';
    }
    
    if (!formData.password) {
      errors.password = 'Senha é obrigatória';
    } else if (formData.password.length < 6) {
      errors.password = 'Senha deve ter pelo menos 6 caracteres';
    }
    
    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    
    // Limpar erros quando o usuário começar a digitar
    if (validationErrors[e.target.name]) {
      setValidationErrors({
        ...validationErrors,
        [e.target.name]: ''
      });
    }
    
    if (error) {
      clearError();
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    try {
      await login(formData.email, formData.password);
      navigate('/dashboard');
    } catch (err) {
      // O erro já é tratado no store
      console.error('Erro no login:', err);
    }
  };

  const handleClickShowPassword = () => {
    setShowPassword(!showPassword);
  };

  const handleFillTestCredentials = () => {
    setFormData({
      email: 'admin@sistema.com',
      password: 'admin123'
    });
    setValidationErrors({});
  };

  const handleFillSpecificCredentials = (credentials) => {
    setFormData({
      email: credentials.email,
      password: credentials.password
    });
    setValidationErrors({});
    if (error) {
      clearError();
    }
  };

  const handleForgotPassword = async () => {
    if (!forgotPasswordEmail) {
      setForgotPasswordMessage('Por favor, insira seu email.');
      return;
    }

    if (!/\S+@\S+\.\S+/.test(forgotPasswordEmail)) {
      setForgotPasswordMessage('Por favor, insira um email válido.');
      return;
    }

    setForgotPasswordLoading(true);
    setForgotPasswordMessage('');

    try {
      const response = await emailService.sendPasswordResetEmail(forgotPasswordEmail);
      
      if (response.success) {
        setForgotPasswordMessage('Email de recuperação enviado com sucesso! Verifique sua caixa de entrada.');
        setTimeout(() => {
          setShowForgotPassword(false);
          setForgotPasswordEmail('');
          setForgotPasswordMessage('');
        }, 3000);
      } else {
        setForgotPasswordMessage('Erro ao enviar email de recuperação. Tente novamente.');
      }
    } catch (error) {
      if (error.message.includes('não encontrado')) {
        setForgotPasswordMessage('Email não encontrado no sistema. Verifique se o email está correto.');
      } else {
        setForgotPasswordMessage('Erro ao enviar email de recuperação. Tente novamente.');
      }
    } finally {
      setForgotPasswordLoading(false);
    }
  };

  const handleCloseForgotPassword = () => {
    setShowForgotPassword(false);
    setForgotPasswordEmail('');
    setForgotPasswordMessage('');
  };

  return (
    <Container component="main" maxWidth="sm">
      <Box
        sx={{
          marginTop: 8,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          minHeight: '80vh',
          justifyContent: 'center',
        }}
      >
        <Card
          elevation={3}
          sx={{
            padding: 4,
            width: '100%',
            maxWidth: 500
          }}
        >
          <CardContent>
            <Box
              sx={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                mb: 3
              }}
            >
              <Person sx={{ fontSize: 60, color: 'primary.main', mb: 2 }} />
              <Typography component="h1" variant="h4" gutterBottom>
                Gestão de Apoiadores
              </Typography>
              <Typography variant="h6" color="text.secondary">
                Faça login para continuar
              </Typography>
            </Box>

            <Divider sx={{ mb: 3 }} />

            {error && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {error}
              </Alert>
            )}

            <Box component="form" onSubmit={handleSubmit} sx={{ width: '100%' }}>
              <TextField
                margin="normal"
                required
                fullWidth
                id="email"
                label="Email"
                name="email"
                autoComplete="email"
                autoFocus
                value={formData.email}
                onChange={handleChange}
                error={!!validationErrors.email}
                helperText={validationErrors.email}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Email color="action" />
                    </InputAdornment>
                  ),
                }}
              />
              
              <TextField
                margin="normal"
                required
                fullWidth
                name="password"
                label="Senha"
                type={showPassword ? 'text' : 'password'}
                id="password"
                autoComplete="current-password"
                value={formData.password}
                onChange={handleChange}
                error={!!validationErrors.password}
                helperText={validationErrors.password}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Lock color="action" />
                    </InputAdornment>
                  ),
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        aria-label="toggle password visibility"
                        onClick={handleClickShowPassword}
                        edge="end"
                      >
                        {showPassword ? <VisibilityOff /> : <Visibility />}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />
              
              <Button
                type="submit"
                fullWidth
                variant="contained"
                sx={{ mt: 3, mb: 2, py: 1.5 }}
                disabled={isLoading}
                startIcon={isLoading && <CircularProgress size={20} />}
              >
                {isLoading ? 'Entrando...' : 'Entrar'}
              </Button>

              <Box sx={{ textAlign: 'center', mb: 2 }}>
                <MuiLink
                  component="button"
                  variant="body2"
                  onClick={() => setShowForgotPassword(true)}
                  sx={{ 
                    textDecoration: 'none',
                    cursor: 'pointer',
                    '&:hover': {
                      textDecoration: 'underline'
                    }
                  }}
                >
                  Esqueceu a senha?
                </MuiLink>
              </Box>

            </Box>

            <Divider sx={{ my: 3 }} />

            <Typography variant="h6" align="center" sx={{ mb: 2, color: 'text.secondary' }}>
              Credenciais de Teste
            </Typography>

            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              {testCredentials.map((credential, index) => (
                <Button
                  key={index}
                  fullWidth
                  variant="outlined"
                  color={credential.color}
                  size="small"
                  sx={{ 
                    py: 1,
                    justifyContent: 'flex-start',
                    textTransform: 'none'
                  }}
                  startIcon={<ContentCopy />}
                  onClick={() => handleFillSpecificCredentials(credential)}
                  disabled={isLoading}
                >
                  <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', flex: 1 }}>
                    <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                      {credential.name}
                    </Typography>
                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                      {credential.role} • {credential.email}
                    </Typography>
                  </Box>
                </Button>
              ))}
            </Box>

            <Alert severity="info" sx={{ mt: 2 }}>
              <Typography variant="body2">
                <strong>Clique em qualquer botão acima</strong> para preencher automaticamente as credenciais de teste do usuário correspondente.
              </Typography>
            </Alert>

            <Divider sx={{ my: 3 }} />

            <Box sx={{ textAlign: 'center' }}>
              <Typography variant="body2" sx={{ mb: 1 }}>
                Não tem uma conta?
              </Typography>
              <Button
                component={Link}
                to="/register"
                variant="outlined"
                startIcon={<PersonAdd />}
                sx={{ textTransform: 'none' }}
              >
                Criar nova conta
              </Button>
            </Box>
          </CardContent>
        </Card>

        {/* Modal de Recuperação de Senha */}
        <Dialog 
          open={showForgotPassword} 
          onClose={handleCloseForgotPassword}
          maxWidth="sm"
          fullWidth
        >
          <DialogTitle>
            Recuperar Senha
          </DialogTitle>
          <DialogContent>
            <Typography variant="body2" sx={{ mb: 2, color: 'text.secondary' }}>
              Digite seu email para receber as instruções de recuperação de senha.
            </Typography>
            
            <TextField
              autoFocus
              margin="dense"
              label="Email"
              type="email"
              fullWidth
              variant="outlined"
              value={forgotPasswordEmail}
              onChange={(e) => setForgotPasswordEmail(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Email color="action" />
                  </InputAdornment>
                ),
              }}
              sx={{ mt: 2 }}
            />

            {forgotPasswordMessage && (
              <Alert 
                severity={forgotPasswordMessage.includes('sucesso') ? 'success' : 'error'} 
                sx={{ mt: 2 }}
              >
                {forgotPasswordMessage}
              </Alert>
            )}
          </DialogContent>
          <DialogActions sx={{ p: 3 }}>
            <Button 
              onClick={handleCloseForgotPassword}
              disabled={forgotPasswordLoading}
            >
              Cancelar
            </Button>
            <Button 
              onClick={handleForgotPassword}
              variant="contained"
              disabled={forgotPasswordLoading}
              startIcon={forgotPasswordLoading && <CircularProgress size={20} />}
            >
              {forgotPasswordLoading ? 'Enviando...' : 'Enviar'}
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    </Container>
  );
};

export default Login;