import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  Switch,
  FormControlLabel,
  Alert,
  Tooltip,
  Fade,
  CircularProgress
} from '@mui/material';
import {
  Edit as EditIcon,
  Settings as SettingsIcon,
  Visibility as VisibilityIcon,
  VisibilityOff as VisibilityOffIcon,
  Save as SaveIcon,
  Close as CloseIcon,
  HowToVote as VoteIcon
} from '@mui/icons-material';
import toast from 'react-hot-toast';
import { electionService, canManageElection } from '../services/electionService';
import { useAuthStore } from '../stores/authStore';

const ElectionBanner = () => {
  const { user } = useAuthStore();
  const [electionData, setElectionData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editDialog, setEditDialog] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    isActive: true
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Verificar se o usuário pode gerenciar eleições
  const canManage = canManageElection(user?.role);

  // Carregar dados da eleição
  const loadElectionData = async () => {
    try {
      setLoading(true);
      const response = await electionService.getElectionInfo();
      setElectionData(response.data);
      setFormData({
        title: response.data.title,
        isActive: response.data.isActive
      });
    } catch (err) {
      console.error('Erro ao carregar dados da eleição:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadElectionData();
  }, []);

  // Abrir dialog de edição
  const handleOpenEdit = () => {
    if (!canManage) {
      toast.error('Apenas administradores podem editar as informações da eleição');
      return;
    }
    setError('');
    setEditDialog(true);
  };

  // Fechar dialog de edição
  const handleCloseEdit = () => {
    setEditDialog(false);
    setError('');
    // Resetar formulário para os dados originais
    setFormData({
      title: electionData?.title || '',
      isActive: electionData?.isActive || true
    });
  };

  // Salvar alterações
  const handleSave = async () => {
    if (!formData.title.trim()) {
      setError('Título da eleição é obrigatório');
      return;
    }

    if (formData.title.trim().length > 200) {
      setError('Título não pode ter mais de 200 caracteres');
      return;
    }

    setSaving(true);
    setError('');

    try {
      const response = await electionService.updateElectionInfo(
        {
          title: formData.title.trim(),
          isActive: formData.isActive
        },
        user?.role,
        user?.id
      );

      setElectionData(response.data);
      toast.success(response.message);
      setEditDialog(false);
    } catch (err) {
      setError(err.message || 'Erro ao salvar alterações');
      toast.error(err.message || 'Erro ao salvar alterações');
    } finally {
      setSaving(false);
    }
  };

  // Toggle visibilidade
  const handleToggleVisibility = async () => {
    if (!canManage) {
      toast.error('Apenas administradores podem alterar a visibilidade');
      return;
    }

    try {
      const response = await electionService.toggleElectionDisplay(user?.role, user?.id);
      setElectionData(response.data);
      toast.success(response.message);
    } catch (err) {
      toast.error(err.message || 'Erro ao alterar visibilidade');
    }
  };

  // Se não há dados ou não está ativo, não exibir
  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', p: 1 }}>
        <CircularProgress size={20} />
      </Box>
    );
  }

  if (!electionData || !electionData.isActive) {
    return null;
  }

  return (
    <>
      <Fade in={true}>
        <Paper
          elevation={2}
          sx={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            background: 'linear-gradient(135deg, #1976d2 0%, #42a5f5 100%)',
            color: 'white',
            py: 1.5,
            px: 3,
            mx: 2,
            mt: 1,
            mb: 2,
            borderRadius: 2,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1300,
            height: 64,
            boxShadow: '0 4px 20px rgba(25, 118, 210, 0.3)'
          }}
        >
          {/* Ícone de eleição */}
          <VoteIcon sx={{ mr: 2, fontSize: 28 }} />
          
          {/* Título da eleição */}
          <Typography
            variant="h6"
            component="div"
            sx={{
              fontWeight: 600,
              textAlign: 'center',
              flex: 1,
              textShadow: '0 1px 3px rgba(0,0,0,0.3)'
            }}
          >
            {electionData.title}
          </Typography>

          {/* Botões de administração (apenas para admins) */}
          {canManage && (
            <Box sx={{ display: 'flex', gap: 1, ml: 2 }}>
              <Tooltip title="Editar informações da eleição">
                <IconButton
                  onClick={handleOpenEdit}
                  sx={{ 
                    color: 'white',
                    '&:hover': { 
                      backgroundColor: 'rgba(255,255,255,0.1)' 
                    }
                  }}
                  size="small"
                >
                  <EditIcon />
                </IconButton>
              </Tooltip>
              
              <Tooltip title={electionData.isActive ? "Ocultar banner" : "Mostrar banner"}>
                <IconButton
                  onClick={handleToggleVisibility}
                  sx={{ 
                    color: 'white',
                    '&:hover': { 
                      backgroundColor: 'rgba(255,255,255,0.1)' 
                    }
                  }}
                  size="small"
                >
                  {electionData.isActive ? <VisibilityOffIcon /> : <VisibilityIcon />}
                </IconButton>
              </Tooltip>
            </Box>
          )}
        </Paper>
      </Fade>

      {/* Dialog de edição */}
      <Dialog 
        open={editDialog} 
        onClose={handleCloseEdit}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <SettingsIcon color="primary" />
            <Typography variant="h6">
              Configurar Eleição
            </Typography>
          </Box>
        </DialogTitle>

        <DialogContent>
          <Box sx={{ pt: 2 }}>
            <TextField
              fullWidth
              label="Título da Eleição"
              value={formData.title}
              onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
              placeholder="Ex: Eleições 2026 - Deputado Estadual - Clodoaldo"
              disabled={saving}
              multiline
              rows={2}
              helperText={`${formData.title.length}/200 caracteres`}
              sx={{ mb: 3 }}
            />

            <FormControlLabel
              control={
                <Switch
                  checked={formData.isActive}
                  onChange={(e) => setFormData(prev => ({ ...prev, isActive: e.target.checked }))}
                  disabled={saving}
                />
              }
              label="Exibir banner da eleição"
              sx={{ mb: 2 }}
            />

            {error && (
              <Alert severity="error" sx={{ mt: 2 }}>
                {error}
              </Alert>
            )}
          </Box>
        </DialogContent>

        <DialogActions sx={{ p: 3 }}>
          <Button 
            onClick={handleCloseEdit}
            disabled={saving}
          >
            Cancelar
          </Button>
          <Button 
            onClick={handleSave}
            variant="contained"
            disabled={saving || !formData.title.trim()}
            startIcon={saving ? <CircularProgress size={20} /> : <SaveIcon />}
          >
            {saving ? 'Salvando...' : 'Salvar'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default ElectionBanner;