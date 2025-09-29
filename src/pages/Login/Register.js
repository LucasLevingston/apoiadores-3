import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
  Stepper,
  Step,
  StepLabel,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions
} from '@mui/material';
import {
  Visibility,
  VisibilityOff,
  Person,
  Email,
  Phone,
  Badge,
  ArrowBack,
  CheckCircle
} from '@mui/icons-material';
import { authService } from '../../services/authService';

const Register = () => {
  const navigate = useNavigate();
  
  const [activeStep, setActiveStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [roleCheck, setRoleCheck] = useState(null);
  const [successDialog, setSuccessDialog] = useState(false);
  
  const [formData, setFormData] = useState({
    cpf: '',
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: ''
  });

  const steps = ['Verificação CPF', 'Dados Pessoais', 'Credenciais'];

  const handleInputChange = (field) => (event) => {
    setFormData(prev => ({
      ...prev,
      [field]: event.target.value
    }));
    setError('');
  };

  const formatCPF = (value) => {
    const numbers = value.replace(/\D/g, '');
    return numbers.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
  };

  const formatPhone = (value) => {
    const numbers = value.replace(/\D/g, '');
    return numbers.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
  };

  const handleCPFChange = (event) => {
    const formatted = formatCPF(event.target.value);
    setFormData(prev => ({ ...prev, cpf: formatted }));
    setError('');
  };

  const handlePhoneChange = (event) => {
    const formatted = formatPhone(event.target.value);
    setFormData(prev => ({ ...prev, phone: formatted }));
  };

  const validateCPF = (cpf) => {
    const numbers = cpf.replace(/\D/g, '');
    return numbers.length === 11;
  };

  const validateEmail = (email) => {
    return /\S+@\S+\.\S+/.test(email);
  };

  const handleCPFVerification = async () => {
    if (!validateCPF(formData.cpf)) {
      setError('CPF deve ter 11 dígitos');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const cpfNumbers = formData.cpf.replace(/\D/g, '');
      const result = await authService.checkSupporterRole(cpfNumbers);
      
      setRoleCheck(result);
      
      if (!result.exists) {
        setError('CPF não encontrado na base de apoiadores. Entre em contato com o administrador.');
        return;
      }

      // Preencher nome automaticamente se encontrado
      if (result.supporter) {
        setFormData(prev => ({
          ...prev,
          name: result.supporter.name
        }));
      }

      setActiveStep(1);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handlePersonalDataNext = () => {
    if (!formData.name.trim()) {
      setError('Nome é obrigatório');
      return;
    }

    if (!validateEmail(formData.email)) {
      setError('Email inválido');
      return;
    }

    setActiveStep(2);
  };

  const handleRegister = async () => {
    if (!formData.password) {
      setError('Senha é obrigatória');
      return;
    }

    if (formData.password.length < 6) {
      setError('Senha deve ter pelo menos 6 caracteres');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Senhas não conferem');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const cpfNumbers = formData.cpf.replace(/\D/g, '');
      
      if (roleCheck.hasRole) {
        // Cadastro direto para apoiadores com função
        const result = await authService.registerWithRole({
          cpf: cpfNumbers,
          email: formData.email,
          password: formData.password,
          confirmPassword: formData.confirmPassword
        });
        
        setSuccess('Conta criada com sucesso! Você pode fazer login agora.');
        setSuccessDialog(true);
      } else {
        // Solicitação de aprovação para apoiadores sem função
        const result = await authService.createRegistrationRequest({
          cpf: cpfNumbers,
          name: formData.name,
          email: formData.email,
          phone: formData.phone.replace(/\D/g, '')
        });
        
        setSuccess('Solicitação enviada para aprovação do seu líder ou coordenador. Você receberá um email quando sua conta for aprovada.');
        setSuccessDialog(true);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    if (activeStep > 0) {
      setActiveStep(activeStep - 1);
    } else {
      navigate('/login');
    }
  };

  const handleSuccessClose = () => {
    setSuccessDialog(false);
    navigate('/login');
  };

  const renderStepContent = () => {
    switch (activeStep) {
      case 0:
        return (
          <Box sx={{ mt: 2 }}>
            <Typography variant="body1" sx={{ mb: 3, textAlign: 'center' }}>
              Digite seu CPF para verificar se você pode criar uma conta
            </Typography>
            
            <TextField
              fullWidth
              label="CPF"
              value={formData.cpf}
              onChange={handleCPFChange}
              placeholder="000.000.000-00"
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Badge />
                  </InputAdornment>
                ),
              }}
              sx={{ mb: 3 }}
            />

            <Button
              fullWidth
              variant="contained"
              onClick={handleCPFVerification}
              disabled={loading || !formData.cpf}
              sx={{ mb: 2 }}
            >
              {loading ? <CircularProgress size={24} /> : 'Verificar CPF'}
            </Button>
          </Box>
        );

      case 1:
        return (
          <Box sx={{ mt: 2 }}>
            {roleCheck && (
              <Alert 
                severity={roleCheck.hasRole ? "success" : "info"} 
                sx={{ mb: 3 }}
              >
                {roleCheck.hasRole 
                  ? `Você possui a função de ${roleCheck.supporter.hierarchicalRole} e pode criar sua conta diretamente.`
                  : 'Sua solicitação será enviada para aprovação do seu líder ou coordenador.'
                }
              </Alert>
            )}

            <TextField
              fullWidth
              label="Nome Completo"
              value={formData.name}
              onChange={handleInputChange('name')}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Person />
                  </InputAdornment>
                ),
              }}
              sx={{ mb: 2 }}
              disabled={roleCheck?.supporter?.name}
            />

            <TextField
              fullWidth
              label="Email"
              type="email"
              value={formData.email}
              onChange={handleInputChange('email')}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Email />
                  </InputAdornment>
                ),
              }}
              sx={{ mb: 2 }}
            />

            <TextField
              fullWidth
              label="Telefone (opcional)"
              value={formData.phone}
              onChange={handlePhoneChange}
              placeholder="(11) 99999-9999"
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Phone />
                  </InputAdornment>
                ),
              }}
              sx={{ mb: 3 }}
            />

            <Button
              fullWidth
              variant="contained"
              onClick={handlePersonalDataNext}
              disabled={!formData.name || !formData.email}
            >
              Continuar
            </Button>
          </Box>
        );

      case 2:
        return (
          <Box sx={{ mt: 2 }}>
            {roleCheck?.hasRole && (
              <Typography variant="body2" sx={{ mb: 3, textAlign: 'center' }}>
                Crie uma senha para acessar sua conta
              </Typography>
            )}

            {!roleCheck?.hasRole && (
              <Alert severity="info" sx={{ mb: 3 }}>
                Após a aprovação, você receberá uma senha temporária por email.
                Não é necessário criar senha agora.
              </Alert>
            )}

            {roleCheck?.hasRole && (
              <>
                <TextField
                  fullWidth
                  label="Senha"
                  type={showPassword ? 'text' : 'password'}
                  value={formData.password}
                  onChange={handleInputChange('password')}
                  InputProps={{
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          onClick={() => setShowPassword(!showPassword)}
                          edge="end"
                        >
                          {showPassword ? <VisibilityOff /> : <Visibility />}
                        </IconButton>
                      </InputAdornment>
                    ),
                  }}
                  sx={{ mb: 2 }}
                />

                <TextField
                  fullWidth
                  label="Confirmar Senha"
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={formData.confirmPassword}
                  onChange={handleInputChange('confirmPassword')}
                  InputProps={{
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                          edge="end"
                        >
                          {showConfirmPassword ? <VisibilityOff /> : <Visibility />}
                        </IconButton>
                      </InputAdornment>
                    ),
                  }}
                  sx={{ mb: 3 }}
                />
              </>
            )}

            <Button
              fullWidth
              variant="contained"
              onClick={handleRegister}
              disabled={loading || (roleCheck?.hasRole && (!formData.password || !formData.confirmPassword))}
            >
              {loading ? (
                <CircularProgress size={24} />
              ) : (
                roleCheck?.hasRole ? 'Criar Conta' : 'Enviar Solicitação'
              )}
            </Button>
          </Box>
        );

      default:
        return null;
    }
  };

  return (
    <Container component="main" maxWidth="sm">
      <Box
        sx={{
          marginTop: 8,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        <Card sx={{ width: '100%', maxWidth: 500 }}>
          <CardContent sx={{ p: 4 }}>
            <Typography component="h1" variant="h4" align="center" gutterBottom>
              Criar Conta
            </Typography>

            <Stepper activeStep={activeStep} sx={{ mb: 4 }}>
              {steps.map((label) => (
                <Step key={label}>
                  <StepLabel>{label}</StepLabel>
                </Step>
              ))}
            </Stepper>

            {error && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {error}
              </Alert>
            )}

            {renderStepContent()}

            <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 3 }}>
              <Button
                startIcon={<ArrowBack />}
                onClick={handleBack}
                disabled={loading}
              >
                {activeStep === 0 ? 'Voltar ao Login' : 'Voltar'}
              </Button>
            </Box>
          </CardContent>
        </Card>

        {/* Dialog de Sucesso */}
        <Dialog open={successDialog} onClose={handleSuccessClose}>
          <DialogTitle sx={{ textAlign: 'center' }}>
            <CheckCircle color="success" sx={{ fontSize: 48, mb: 1 }} />
            <Typography variant="h6">
              {roleCheck?.hasRole ? 'Conta Criada!' : 'Solicitação Enviada!'}
            </Typography>
          </DialogTitle>
          <DialogContent>
            <Typography align="center">
              {success}
            </Typography>
          </DialogContent>
          <DialogActions sx={{ justifyContent: 'center', pb: 3 }}>
            <Button variant="contained" onClick={handleSuccessClose}>
              Ir para Login
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    </Container>
  );
};

export default Register;