import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  CircularProgress,
  Alert,
  TextField,
  InputAdornment,
  IconButton,
  Tooltip
} from '@mui/material';
import {
  WhatsApp as WhatsAppIcon,
  Edit as EditIcon
} from '@mui/icons-material';

import supporterService from '../services/supporterService';
import { useAuthStore } from '../stores/authStore';

const SupporterSelector = ({ selectedSupporterId, onSupporterChange, disabled = false }) => {
  const { user } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [cpf, setCpf] = useState('');
  const [supporterName, setSupporterName] = useState('');
  const [selectedSupporter, setSelectedSupporter] = useState(null);
  const [cpfError, setCpfError] = useState('');

  // Definir valores padrão do usuário logado
  useEffect(() => {
    if (user && user.cpf && user.name && !selectedSupporterId) {
      // Formatar o CPF do usuário
      const formattedCpf = user.cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
      setCpf(formattedCpf);
      setSupporterName(user.name);
      
      // Criar um objeto supporter simulado com os dados do usuário
      const userAsSupporter = {
        id: user.id,
        name: user.name,
        cpf: formattedCpf,
        hierarchicalRole: user.hierarchicalRole || user.role,
        neighborhood: user.neighborhood || 'N/A',
        city: user.region || 'N/A',
        status: 'active',
        subordinatesCount: 0
      };
      
      setSelectedSupporter(userAsSupporter);
      if (onSupporterChange) {
        onSupporterChange(user.id, userAsSupporter);
      }
    }
  }, [user, selectedSupporterId, onSupporterChange]);

  // Carregar apoiador selecionado se houver um ID
  useEffect(() => {
    if (selectedSupporterId && (!selectedSupporter || selectedSupporter.id !== selectedSupporterId)) {
      loadSupporterById(selectedSupporterId);
    }
  }, [selectedSupporterId]);

  // Buscar apoiador por CPF quando CPF é alterado
  useEffect(() => {
    if (cpf.trim().length > 0) { // Qualquer CPF digitado
      searchSupporterByCpf(cpf);
    } else {
      // Limpar nome quando CPF é alterado e está vazio
      setSupporterName('');
      setSelectedSupporter(null);
      setCpfError('');
      if (onSupporterChange) {
        onSupporterChange(null, null);
      }
    }
  }, [cpf]);

  const loadSupporterById = async (id) => {
    try {
      setLoading(true);
      setError(null);
      
      const supporter = await supporterService.getSupporterById(id);
      setSelectedSupporter(supporter);
      setSupporterName(supporter.name);
      setCpf(supporter.cpf);
      setCpfError('');
    } catch (err) {
      console.error('Erro ao carregar apoiador:', err);
      setError('Erro ao carregar apoiador');
    } finally {
      setLoading(false);
    }
  };

  const searchSupporterByCpf = async (cpfValue) => {
    try {
      setLoading(true);
      setError(null);
      setCpfError('');
      
      // Buscar apoiador por CPF (sem validação de formato)
      const supporters = await supporterService.searchSupporters(cpfValue, 1);
      const supporter = supporters.find(s => s.cpf.replace(/\D/g, '') === cpfValue.replace(/\D/g, ''));
      
      if (supporter) {
        // Buscar dados completos do apoiador
        const fullSupporter = await supporterService.getSupporterById(supporter.id);
        setSelectedSupporter(fullSupporter);
        setSupporterName(fullSupporter.name);
        setCpfError('');
        if (onSupporterChange) {
          onSupporterChange(fullSupporter.id, fullSupporter);
        }
      } else {
        // Não mostrar erro, apenas limpar campos se CPF não for encontrado
        setSupporterName('');
        setSelectedSupporter(null);
        setCpfError('');
        if (onSupporterChange) {
          onSupporterChange(null, null);
        }
      }
    } catch (err) {
      console.error('Erro ao buscar apoiador por CPF:', err);
      // Não mostrar erro para o usuário, apenas limpar campos
      setSupporterName('');
      setSelectedSupporter(null);
      setCpfError('');
    } finally {
      setLoading(false);
    }
  };

  const handleCpfChange = (event) => {
    const value = event.target.value;
    setCpf(value);
  };

  const getHierarchicalRoleLabel = (role) => {
    const roleLabels = {
      'coordenador_geral': 'Coordenador Geral',
      'coordenador_regional': 'Coordenador Regional',
      'coordenador_local': 'Coordenador Local',
      'lider_comunitario': 'Líder Comunitário',
      'apoiador': 'Apoiador'
    };
    return roleLabels[role] || role;
  };

  return (
    <Box sx={{ mb: 3 }}>
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}
      
      <TextField
        label="CPF"
        placeholder="Digite o CPF..."
        value={cpf}
        onChange={handleCpfChange}
        disabled={disabled}
        fullWidth
        size="small"
        sx={{ mb: 1 }}
        error={!!cpfError}
        helperText={cpfError || "Digite o CPF"}
        InputProps={{
          endAdornment: loading ? (
            <InputAdornment position="end">
              <CircularProgress size={16} />
            </InputAdornment>
          ) : null,
        }}
      />

      <TextField
        label="Nome"
        value={supporterName}
        disabled={true}
        fullWidth
        size="small"
        sx={{ mb: 1 }}
        placeholder="Nome aparecerá automaticamente"
        InputProps={{}}
      />
      
      {selectedSupporter && (
        <Box sx={{ 
          mt: 0.5, 
          p: 0.5, 
          bgcolor: 'background.paper', 
          borderRadius: 0.5, 
          border: 1, 
          borderColor: 'divider',
          textAlign: 'center',
          maxWidth: 80,
          mx: 'auto',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center'
        }}>
          <Typography variant="caption" fontWeight="medium" sx={{ fontSize: '0.5rem', lineHeight: 0.8 }}>
            {selectedSupporter.name.split(' ')[0]}
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.4rem', lineHeight: 0.8 }}>
            {getHierarchicalRoleLabel(selectedSupporter.hierarchicalRole)}
          </Typography>
          <Typography variant="h6" fontWeight="bold" color="primary" sx={{ fontSize: '0.8rem', lineHeight: 0.8, my: 0.2 }}>
            {selectedSupporter.subordinatesCount || 0}
          </Typography>
          <Box sx={{ display: 'flex', gap: 0.2, mt: 0.2 }}>
            <Tooltip title="WhatsApp">
              <IconButton 
                size="small" 
                sx={{ p: 0.1, minWidth: 'auto', width: 16, height: 16 }}
                onClick={() => {
                  const phone = selectedSupporter.phone || selectedSupporter.whatsapp;
                  if (phone) {
                    window.open(`https://wa.me/55${phone.replace(/\D/g, '')}`, '_blank');
                  }
                }}
              >
                <WhatsAppIcon sx={{ fontSize: '0.6rem', color: '#25D366' }} />
              </IconButton>
            </Tooltip>
            <Tooltip title="Alterar Função">
              <IconButton 
                size="small" 
                sx={{ p: 0.1, minWidth: 'auto', width: 16, height: 16 }}
                onClick={() => {
                  // Aqui você pode adicionar a lógica para alterar função
                  console.log('Alterar função do apoiador:', selectedSupporter.id);
                }}
              >
                <EditIcon sx={{ fontSize: '0.6rem', color: 'primary.main' }} />
              </IconButton>
            </Tooltip>
          </Box>
        </Box>
      )}
    </Box>
  );
};

export default SupporterSelector;