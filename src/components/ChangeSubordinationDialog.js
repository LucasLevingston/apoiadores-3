import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Box,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  CircularProgress,
  Chip,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Divider,
  Paper
} from '@mui/material';
import {
  Close as CloseIcon,
  SwapHoriz as SwapIcon,
  Person as PersonIcon,
  Warning as WarningIcon,
  CheckCircle as CheckIcon,
  Groups as GroupsIcon
} from '@mui/icons-material';
import { supporterService } from '../services/supporterService';
import { historyService, ACTION_TYPES } from '../services/historyService';
import { useAuthStore } from '../stores/authStore';

const ChangeSubordinationDialog = ({ open, supporter, onClose, onSuccess }) => {
  const { user } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [availableLeaders, setAvailableLeaders] = useState([]);
  const [selectedLeader, setSelectedLeader] = useState('');
  const [currentLeader, setCurrentLeader] = useState(null);
  const [subordinates, setSubordinates] = useState([]);
  const [validationErrors, setValidationErrors] = useState([]);
  const [validationWarnings, setValidationWarnings] = useState([]);

  useEffect(() => {
    if (open && supporter) {
      loadData();
    }
  }, [open, supporter]);

  useEffect(() => {
    if (selectedLeader && supporter) {
      validateSubordinationChange();
    }
  }, [selectedLeader, supporter]);

  const loadData = async () => {
    if (!supporter) return;

    try {
      setLoading(true);
      
      // Carregar líderes disponíveis
      const leaders = await supporterService.getAvailableLeaders(supporter.id);
      setAvailableLeaders(leaders);

      // Carregar líder atual
      if (supporter.subordinateOf) {
        const allSupporters = await supporterService.getSupporters();
        const current = allSupporters.data.find(s => s.id === supporter.subordinateOf);
        setCurrentLeader(current);
      } else {
        setCurrentLeader(null);
      }

      // Carregar subordinados do apoiador
      const supporterSubordinates = await supporterService.getSubordinates(supporter.id);
      setSubordinates(supporterSubordinates);

    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    } finally {
      setLoading(false);
    }
  };

  const validateSubordinationChange = async () => {
    if (!selectedLeader || !supporter) {
      setValidationErrors([]);
      setValidationWarnings([]);
      return;
    }

    const errors = [];
    const warnings = [];

    try {
      // Buscar dados do novo líder
      const allSupporters = await supporterService.getSupporters();
      const newLeader = allSupporters.data.find(s => s.id === selectedLeader);
      
      if (!newLeader) {
        errors.push('Líder selecionado não encontrado');
        setValidationErrors(errors);
        return;
      }

      // Validação 1: Não pode ser subordinado de si mesmo
      if (selectedLeader === supporter.id) {
        errors.push('Um apoiador não pode ser subordinado de si mesmo');
      }

      // Validação 2: Verificar hierarquia circular
      const wouldCreateCircle = await checkCircularHierarchy(supporter.id, selectedLeader);
      if (wouldCreateCircle) {
        errors.push('Esta alteração criaria uma hierarquia circular');
      }

      // Validação 3: Verificar se o novo líder pode ter este subordinado
      const canHaveSubordinate = await validateHierarchicalLevel(supporter, newLeader);
      if (!canHaveSubordinate.valid) {
        errors.push(canHaveSubordinate.message);
      }

      // Validação 4: Verificar permissões do usuário atual
      const hasPermission = await validateUserPermission(supporter, newLeader);
      if (!hasPermission.valid) {
        errors.push(hasPermission.message);
      }

      // Aviso 1: Mudança de região/cidade
      if (supporter.city !== newLeader.city) {
        warnings.push(`O apoiador mudará de ${supporter.city} para ${newLeader.city}`);
      }

      // Aviso 2: Subordinados serão afetados
      if (subordinates.length > 0) {
        warnings.push(`Esta alteração pode afetar ${subordinates.length} subordinado(s) deste apoiador`);
      }

      setValidationErrors(errors);
      setValidationWarnings(warnings);

    } catch (error) {
      console.error('Erro na validação:', error);
      setValidationErrors(['Erro ao validar alteração']);
    }
  };

  const checkCircularHierarchy = async (supporterId, newLeaderId) => {
    try {
      // Verificar se o novo líder é subordinado (direto ou indireto) do apoiador atual
      const supporterSubordinates = await supporterService.getSubordinates(supporterId);
      return supporterSubordinates.some(sub => sub.id === newLeaderId);
    } catch (error) {
      console.error('Erro ao verificar hierarquia circular:', error);
      return false;
    }
  };

  const validateHierarchicalLevel = async (supporter, newLeader) => {
    const hierarchicalLevels = {
      'Principal': 1,
      'Coordenador Geral': 2,
      'Coordenador Regional': 3,
      'Líder': 4,
      'Apoiador': 5
    };

    const supporterLevel = hierarchicalLevels[supporter.hierarchicalRole] || 5;
    const leaderLevel = hierarchicalLevels[newLeader.hierarchicalRole] || 5;

    // O líder deve ter nível hierárquico menor (mais alto na hierarquia)
    if (leaderLevel >= supporterLevel) {
      return {
        valid: false,
        message: `Um ${newLeader.hierarchicalRole} não pode ser líder de um ${supporter.hierarchicalRole}`
      };
    }

    return { valid: true };
  };

  const validateUserPermission = async (supporter, newLeader) => {
    const userRole = user?.hierarchicalRole || user?.role;

    // Administradores podem fazer qualquer alteração
    if (userRole === 'Administrador') {
      return { valid: true };
    }

    // Principais podem alterar qualquer subordinação (exceto outros Principais)
    if (userRole === 'Principal') {
      if (supporter.hierarchicalRole === 'Principal') {
        return {
          valid: false,
          message: 'Não é possível alterar a subordinação de outro Principal'
        };
      }
      return { valid: true };
    }

    // Outros usuários só podem alterar subordinação de seus próprios subordinados
    const userSubordinates = await supporterService.getSubordinates(user.id);
    const isUserSubordinate = userSubordinates.some(sub => sub.id === supporter.id);

    if (!isUserSubordinate) {
      return {
        valid: false,
        message: 'Você só pode alterar a subordinação de seus próprios subordinados'
      };
    }

    return { valid: true };
  };

  const handleConfirm = async () => {
    if (validationErrors.length > 0) {
      return;
    }

    try {
      setLoading(true);

      const oldLeaderData = currentLeader;
      const newLeaderData = availableLeaders.find(l => l.id === selectedLeader);

      // Atualizar subordinação
      await supporterService.updateSupporter(supporter.id, {
        subordinateOf: selectedLeader
      });

      // Registrar no histórico
      await supporterService.logSupporterAction(
        ACTION_TYPES.SUBORDINATION_CHANGE,
        supporter.id,
        {
          subordinateOf: {
            old: oldLeaderData ? { id: oldLeaderData.id, name: oldLeaderData.name } : null,
            new: { id: newLeaderData.id, name: newLeaderData.name }
          }
        },
        `Subordinação alterada de ${oldLeaderData?.name || 'nenhum'} para ${newLeaderData.name}`
      );

      onSuccess?.();
      handleClose();

    } catch (error) {
      console.error('Erro ao alterar subordinação:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setSelectedLeader('');
    setValidationErrors([]);
    setValidationWarnings([]);
    onClose();
  };

  if (!supporter) return null;

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth="md"
      fullWidth
    >
      <DialogTitle>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <SwapIcon />
          <Typography variant="h6">
            Alterar Subordinação
          </Typography>
        </Box>
        <Typography variant="subtitle2" color="text.secondary">
          {supporter.name} - {supporter.hierarchicalRole}
        </Typography>
      </DialogTitle>

      <DialogContent dividers>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <CircularProgress />
          </Box>
        ) : (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            {/* Situação Atual */}
            <Paper sx={{ p: 2 }}>
              <Typography variant="subtitle1" fontWeight="medium" sx={{ mb: 1 }}>
                Situação Atual
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <PersonIcon fontSize="small" />
                <Typography variant="body2">
                  Subordinado a: {currentLeader ? currentLeader.name : 'Nenhum (Principal)'}
                </Typography>
              </Box>
              {subordinates.length > 0 && (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1 }}>
                  <GroupsIcon fontSize="small" />
                  <Typography variant="body2">
                    Possui {subordinates.length} subordinado(s)
                  </Typography>
                </Box>
              )}
            </Paper>

            {/* Seleção do Novo Líder */}
            <FormControl fullWidth>
              <InputLabel>Novo Líder</InputLabel>
              <Select
                value={selectedLeader}
                label="Novo Líder"
                onChange={(e) => setSelectedLeader(e.target.value)}
                disabled={loading}
              >
                <MenuItem value="">
                  <em>Selecione um líder</em>
                </MenuItem>
                {availableLeaders.map((leader) => (
                  <MenuItem key={leader.id} value={leader.id}>
                    <Box>
                      <Typography variant="body1">
                        {leader.name}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {leader.hierarchicalRole} - {leader.city}
                      </Typography>
                    </Box>
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            {/* Erros de Validação */}
            {validationErrors.length > 0 && (
              <Alert severity="error" icon={<WarningIcon />}>
                <Typography variant="subtitle2" sx={{ mb: 1 }}>
                  Problemas encontrados:
                </Typography>
                <List dense>
                  {validationErrors.map((error, index) => (
                    <ListItem key={index} sx={{ py: 0 }}>
                      <ListItemText primary={error} />
                    </ListItem>
                  ))}
                </List>
              </Alert>
            )}

            {/* Avisos */}
            {validationWarnings.length > 0 && validationErrors.length === 0 && (
              <Alert severity="warning">
                <Typography variant="subtitle2" sx={{ mb: 1 }}>
                  Atenção:
                </Typography>
                <List dense>
                  {validationWarnings.map((warning, index) => (
                    <ListItem key={index} sx={{ py: 0 }}>
                      <ListItemText primary={warning} />
                    </ListItem>
                  ))}
                </List>
              </Alert>
            )}

            {/* Confirmação */}
            {selectedLeader && validationErrors.length === 0 && (
              <Alert severity="success" icon={<CheckIcon />}>
                <Typography variant="body2">
                  A subordinação será alterada com sucesso.
                </Typography>
              </Alert>
            )}
          </Box>
        )}
      </DialogContent>

      <DialogActions>
        <Button onClick={handleClose}>
          Cancelar
        </Button>
        <Button
          onClick={handleConfirm}
          variant="contained"
          disabled={!selectedLeader || validationErrors.length > 0 || loading}
          startIcon={loading ? <CircularProgress size={20} /> : <SwapIcon />}
        >
          {loading ? 'Alterando...' : 'Confirmar Alteração'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ChangeSubordinationDialog;