import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  Grid,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  Box,
  Typography,
  Chip,
  CircularProgress
} from '@mui/material';
import {
  Person as PersonIcon,
  Email as EmailIcon,
  AdminPanelSettings as AdminIcon,
  Star as StarIcon,
  TrendingUp as TrendingUpIcon,
  Group as GroupIcon
} from '@mui/icons-material';
import toast from 'react-hot-toast';
import { userService, canEditUser, canEditPrincipal } from '../services/userService';

const roleOptions = [
  { value: 'admin', label: 'Administrador', icon: <AdminIcon />, color: 'error' },
  { value: 'principal', label: 'Principal', icon: <StarIcon />, color: 'warning' },
  { value: 'coordenador_geral', label: 'Coordenador Geral', icon: <TrendingUpIcon />, color: 'secondary' },
  { value: 'coordenador_regional', label: 'Coordenador Regional', icon: <GroupIcon />, color: 'info' },
  { value: 'lider', label: 'Líder', icon: <PersonIcon />, color: 'success' },
  { value: 'apoiador', label: 'Apoiador', icon: <PersonIcon />, color: 'default' }
];

const UserEditDialog = ({ open, onClose, user, currentUser, onUserUpdated }) => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    role: '',
    hierarchicalRole: '',
    active: true
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Verificar se pode editar este usuário
  const canEdit = user ? canEditUser(currentUser?.role, user.role, currentUser?.id, user.id) : false;
  const canEditPrincipalUser = user ? canEditPrincipal(currentUser?.role, currentUser?.id, user.id) : false;

  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || '',
        email: user.email || '',
        role: user.role || '',
        hierarchicalRole: user.hierarchicalRole || '',
        active: user.active !== undefined ? user.active : true
      });
      setError('');
    }
  }, [user]);

  const handleChange = (field) => (event) => {
    const value = event.target.value;
    setFormData(prev => ({
      ...prev,
      [field]: value,
      // Atualizar hierarchicalRole automaticamente baseado no role
      ...(field === 'role' && {
        hierarchicalRole: roleOptions.find(opt => opt.value === value)?.label || value
      })
    }));
  };

  const handleSubmit = async () => {
    if (!user) return;

    // Validações
    if (!formData.name.trim()) {
      setError('Nome é obrigatório');
      return;
    }

    if (!formData.email.trim()) {
      setError('Email é obrigatório');
      return;
    }

    if (!/\S+@\S+\.\S+/.test(formData.email)) {
      setError('Email inválido');
      return;
    }

    if (!formData.role) {
      setError('Função é obrigatória');
      return;
    }

    // Verificação especial para editar principal
    if (user.role === 'principal' && !canEditPrincipalUser) {
      setError('Apenas administradores podem editar o cadastro do Principal');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const updatedUser = await userService.updateUser(
        user.id, 
        {
          name: formData.name.trim(),
          email: formData.email.trim(),
          role: formData.role,
          hierarchicalRole: formData.hierarchicalRole,
          active: formData.active
        },
        currentUser?.role,
        currentUser?.id
      );

      toast.success('Usuário atualizado com sucesso!');
      onUserUpdated(updatedUser);
      onClose();
    } catch (err) {
      setError(err.message || 'Erro ao atualizar usuário');
      toast.error(err.message || 'Erro ao atualizar usuário');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    if (!loading) {
      setError('');
      onClose();
    }
  };

  if (!user) return null;

  // Filtrar opções de role baseado nas permissões
  const getAvailableRoles = () => {
    if (currentUser?.role === 'admin') {
      return roleOptions; // Admin pode definir qualquer role
    }
    
    if (currentUser?.role === 'principal') {
      return roleOptions.filter(opt => !['admin', 'principal'].includes(opt.value));
    }
    
    if (currentUser?.role === 'coordenador_geral') {
      return roleOptions.filter(opt => 
        ['coordenador_regional', 'lider', 'apoiador'].includes(opt.value)
      );
    }
    
    return [];
  };

  const availableRoles = getAvailableRoles();

  return (
    <Dialog 
      open={open} 
      onClose={handleClose}
      maxWidth="md"
      fullWidth
    >
      <DialogTitle>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <PersonIcon color="primary" />
          <Typography variant="h6">
            Editar Usuário
          </Typography>
          {user.role === 'principal' && (
            <Chip 
              label="Principal" 
              color="warning" 
              size="small"
              icon={<StarIcon />}
            />
          )}
        </Box>
      </DialogTitle>

      <DialogContent>
        {!canEdit ? (
          <Alert severity="error" sx={{ mb: 2 }}>
            {user.role === 'principal' 
              ? 'Apenas o próprio Principal pode editar seu cadastro'
              : 'Você não tem permissão para editar este usuário'
            }
          </Alert>
        ) : (
          <Grid container spacing={3} sx={{ mt: 1 }}>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Nome"
                value={formData.name}
                onChange={handleChange('name')}
                disabled={loading || !canEdit}
                InputProps={{
                  startAdornment: <PersonIcon sx={{ mr: 1, color: 'action.active' }} />
                }}
              />
            </Grid>

            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Email"
                type="email"
                value={formData.email}
                onChange={handleChange('email')}
                disabled={loading || !canEdit}
                InputProps={{
                  startAdornment: <EmailIcon sx={{ mr: 1, color: 'action.active' }} />
                }}
              />
            </Grid>

            <Grid item xs={12} md={6}>
              <FormControl fullWidth disabled={loading || !canEdit}>
                <InputLabel>Função</InputLabel>
                <Select
                  value={formData.role}
                  onChange={handleChange('role')}
                  label="Função"
                >
                  {availableRoles.map((option) => (
                    <MenuItem key={option.value} value={option.value}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        {option.icon}
                        {option.label}
                      </Box>
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12} md={6}>
              <FormControl fullWidth disabled={loading || !canEdit}>
                <InputLabel>Status</InputLabel>
                <Select
                  value={formData.active}
                  onChange={handleChange('active')}
                  label="Status"
                >
                  <MenuItem value={true}>Ativo</MenuItem>
                  <MenuItem value={false}>Inativo</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            {user?.role === 'principal' && currentUser?.role !== 'admin' && (
              <Grid item xs={12}>
                <Alert severity="warning">
                  <Typography variant="body2">
                    <strong>Atenção:</strong> Apenas administradores podem editar o cadastro do Principal.
                  </Typography>
                </Alert>
              </Grid>
            )}
            
            {currentUser?.role === 'principal' && currentUser?.id === user?.id && (
              <Grid item xs={12}>
                <Alert severity="warning">
                  <Typography variant="body2">
                    <strong>Atenção:</strong> O Principal não pode editar seu próprio cadastro.
                  </Typography>
                </Alert>
              </Grid>
            )}
            
            {currentUser?.role === 'principal' && user?.role === 'admin' && (
              <Grid item xs={12}>
                <Alert severity="warning">
                  <Typography variant="body2">
                    <strong>Atenção:</strong> O Principal não pode editar administradores.
                  </Typography>
                </Alert>
              </Grid>
            )}

            {error && (
              <Grid item xs={12}>
                <Alert severity="error">
                  {error}
                </Alert>
              </Grid>
            )}
          </Grid>
        )}
      </DialogContent>

      <DialogActions sx={{ p: 3 }}>
        <Button 
          onClick={handleClose}
          disabled={loading}
        >
          Cancelar
        </Button>
        {canEdit && (
          <Button 
            onClick={handleSubmit}
            variant="contained"
            disabled={loading}
            startIcon={loading && <CircularProgress size={20} />}
          >
            {loading ? 'Salvando...' : 'Salvar'}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
};

export default UserEditDialog;