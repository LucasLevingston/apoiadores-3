import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Box,
  Alert,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  FormControlLabel,
  Radio,
  RadioGroup,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Divider,
  CircularProgress,
  Chip
} from '@mui/material';
import {
  Warning as WarningIcon,
  Person as PersonIcon,
  Group as GroupIcon,
  SwapHoriz as SwapIcon
} from '@mui/icons-material';
import supporterService from '../services/supporterService';
import { historyService, ACTION_TYPES } from '../services/historyService';

const SupporterActionConfirmDialog = ({
  open,
  onClose,
  supporter,
  action, // 'delete' ou 'inactivate'
  onConfirm,
  currentUser
}) => {
  const [subordinates, setSubordinates] = useState([]);
  const [availableLeaders, setAvailableLeaders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [actionType, setActionType] = useState('mass'); // 'mass' ou 'reallocate'
  const [selectedLeader, setSelectedLeader] = useState(currentUser?.id || '');
  const [loadingData, setLoadingData] = useState(false);

  const actionLabels = {
    delete: {
      title: 'Confirmar Exclusão',
      action: 'excluir',
      massAction: 'excluídos',
      color: 'error'
    },
    inactivate: {
      title: 'Confirmar Inativação',
      action: 'inativar',
      massAction: 'inativados',
      color: 'warning'
    },
    activate: {
      title: 'Confirmar Ativação',
      action: 'ativar',
      massAction: 'ativados',
      color: 'success'
    }
  };

  const currentActionLabel = actionLabels[action] || actionLabels.delete;

  useEffect(() => {
    if (open && supporter) {
      loadSubordinatesAndLeaders();
    }
  }, [open, supporter]);

  const loadSubordinatesAndLeaders = async () => {
    setLoadingData(true);
    try {
      const [subordinatesData, leadersData] = await Promise.all([
        supporterService.getSubordinates(supporter.id),
        supporterService.getAvailableLeaders(supporter.id)
      ]);
      
      setSubordinates(subordinatesData);
      setAvailableLeaders(leadersData);
      
      // Definir usuário atual como padrão se disponível
      if (currentUser && leadersData.find(l => l.id === currentUser.id)) {
        setSelectedLeader(currentUser.id);
      } else if (leadersData.length > 0) {
        setSelectedLeader(leadersData[0].id);
      }
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    } finally {
      setLoadingData(false);
    }
  };

  const handleConfirm = async () => {
    setLoading(true);
    try {
      let result;
      
      if (subordinates.length === 0) {
        // Sem subordinados, ação simples
        if (action === 'delete') {
          result = await supporterService.deleteWithSubordinates(supporter.id, false);
          await supporterService.logSupporterAction(
            ACTION_TYPES.DELETE,
            supporter.id,
            { status: { old: supporter.status, new: 'deleted' } },
            'Apoiador excluído do sistema'
          );
        } else if (action === 'activate') {
          // Verificar LGPD antes de ativar
          const lgpdCheck = await supporterService.canActivateSupporter(supporter.id);
          if (!lgpdCheck.canActivate) {
            throw new Error('Apoiador não pode ser ativado: LGPD não aceito. É necessário que o apoiador aceite os termos LGPD antes da ativação.');
          }
          
          result = await supporterService.activateWithSubordinates(supporter.id, false);
          await supporterService.logSupporterAction(
            ACTION_TYPES.REACTIVATE,
            supporter.id,
            { status: { old: supporter.status, new: 'active' } },
            'Apoiador ativado'
          );
        } else {
          result = await supporterService.inactivateWithSubordinates(supporter.id, false);
          await supporterService.logSupporterAction(
            ACTION_TYPES.INACTIVATE,
            supporter.id,
            { status: { old: supporter.status, new: 'inactive' } },
            'Apoiador inativado'
          );
        }
      } else if (actionType === 'mass') {
        // Ação em massa (incluir subordinados)
        if (action === 'delete') {
          result = await supporterService.deleteWithSubordinates(supporter.id, true);
          await supporterService.logSupporterAction(
            ACTION_TYPES.BULK_DELETE,
            supporter.id,
            { 
              status: { old: supporter.status, new: 'deleted' },
              subordinatesAffected: { old: null, new: subordinates.length }
            },
            `Apoiador e ${subordinates.length} subordinados excluídos`
          );
        } else if (action === 'activate') {
          // Verificar LGPD antes de ativar
          const lgpdCheck = await supporterService.canActivateSupporter(supporter.id);
          if (!lgpdCheck.canActivate) {
            throw new Error('Apoiador não pode ser ativado: LGPD não aceito. É necessário que o apoiador aceite os termos LGPD antes da ativação.');
          }
          
          result = await supporterService.activateWithSubordinates(supporter.id, true);
          await supporterService.logSupporterAction(
            ACTION_TYPES.REACTIVATE,
            supporter.id,
            { 
              status: { old: supporter.status, new: 'active' },
              subordinatesAffected: { old: null, new: subordinates.length }
            },
            `Apoiador e ${subordinates.length} subordinados ativados`
          );
        } else {
          result = await supporterService.inactivateWithSubordinates(supporter.id, true);
          await supporterService.logSupporterAction(
            ACTION_TYPES.BULK_INACTIVATE,
            supporter.id,
            { 
              status: { old: supporter.status, new: 'inactive' },
              subordinatesAffected: { old: null, new: subordinates.length }
            },
            `Apoiador e ${subordinates.length} subordinados inativados`
          );
        }
      } else {
        // Realocar subordinados antes da ação
        const leaderData = availableLeaders.find(l => l.id === selectedLeader);
        await supporterService.reallocateSubordinates(supporter.id, selectedLeader);
        
        // Registrar realocação
        await supporterService.logSupporterAction(
          ACTION_TYPES.REALLOCATION,
          supporter.id,
          { 
            subordinatesReallocated: { old: null, new: subordinates.length },
            newLeader: { old: null, new: leaderData?.name }
          },
          `${subordinates.length} subordinados realocados para ${leaderData?.name}`
        );
        
        if (action === 'delete') {
          result = await supporterService.deleteWithSubordinates(supporter.id, false);
          await supporterService.logSupporterAction(
            ACTION_TYPES.DELETE,
            supporter.id,
            { status: { old: supporter.status, new: 'deleted' } },
            'Apoiador excluído após realocação de subordinados'
          );
        } else if (action === 'activate') {
          // Verificar LGPD antes de ativar
          const lgpdCheck = await supporterService.canActivateSupporter(supporter.id);
          if (!lgpdCheck.canActivate) {
            throw new Error('Apoiador não pode ser ativado: LGPD não aceito. É necessário que o apoiador aceite os termos LGPD antes da ativação.');
          }
          
          result = await supporterService.activateWithSubordinates(supporter.id, false);
          await supporterService.logSupporterAction(
            ACTION_TYPES.REACTIVATE,
            supporter.id,
            { status: { old: supporter.status, new: 'active' } },
            'Apoiador ativado após realocação de subordinados'
          );
        } else {
          result = await supporterService.inactivateWithSubordinates(supporter.id, false);
          await supporterService.logSupporterAction(
            ACTION_TYPES.INACTIVATE,
            supporter.id,
            { status: { old: supporter.status, new: 'inactive' } },
            'Apoiador inativado após realocação de subordinados'
          );
        }
      }
      
      onConfirm(result);
      handleClose();
    } catch (error) {
      console.error('Erro na ação:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setSubordinates([]);
    setAvailableLeaders([]);
    setActionType('mass');
    setSelectedLeader(currentUser?.id || '');
    setLoading(false);
    setLoadingData(false);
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
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <WarningIcon color={currentActionLabel.color} />
        {currentActionLabel.title}
      </DialogTitle>
      
      <DialogContent>
        {loadingData ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
            <CircularProgress />
          </Box>
        ) : (
          <>
            <Alert severity={currentActionLabel.color} sx={{ mb: 2 }}>
              Tem certeza que deseja {currentActionLabel.action} o apoiador "{supporter.name}"?
              {action === 'delete' && ' Esta ação não pode ser desfeita.'}
            </Alert>

            {subordinates.length > 0 && (
              <>
                <Box sx={{ mb: 2 }}>
                  <Typography variant="h6" sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                    <GroupIcon />
                    Subordinados Impactados ({subordinates.length})
                  </Typography>
                  
                  <List dense sx={{ maxHeight: 200, overflow: 'auto', border: 1, borderColor: 'divider', borderRadius: 1 }}>
                    {subordinates.map((subordinate, index) => (
                      <React.Fragment key={subordinate.id}>
                        <ListItem>
                          <ListItemIcon>
                            <PersonIcon fontSize="small" />
                          </ListItemIcon>
                          <ListItemText
                            primary={subordinate.name}
                            secondary={
                              <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                                <Chip 
                                  label={subordinate.hierarchicalRole} 
                                  size="small" 
                                  variant="outlined" 
                                />
                                <Typography variant="caption">
                                  {subordinate.neighborhood}, {subordinate.city}
                                </Typography>
                              </Box>
                            }
                          />
                        </ListItem>
                        {index < subordinates.length - 1 && <Divider />}
                      </React.Fragment>
                    ))}
                  </List>
                </Box>

                <Box sx={{ mb: 2 }}>
                  <Typography variant="subtitle1" gutterBottom>
                    O que fazer com os subordinados?
                  </Typography>
                  
                  <RadioGroup
                    value={actionType}
                    onChange={(e) => setActionType(e.target.value)}
                  >
                    <FormControlLabel
                      value="mass"
                      control={<Radio />}
                      label={
                        <Box>
                          <Typography variant="body2">
                            {currentActionLabel.action.charAt(0).toUpperCase() + currentActionLabel.action.slice(1)} todos os subordinados junto
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            Todos os {subordinates.length} subordinados serão {currentActionLabel.massAction} automaticamente
                          </Typography>
                        </Box>
                      }
                    />
                    <FormControlLabel
                      value="reallocate"
                      control={<Radio />}
                      label={
                        <Box>
                          <Typography variant="body2">
                            Realocar subordinados para outro líder
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            Os subordinados serão transferidos para um novo líder antes da {currentActionLabel.action}
                          </Typography>
                        </Box>
                      }
                    />
                  </RadioGroup>
                </Box>

                {actionType === 'reallocate' && (
                  <Box sx={{ mb: 2 }}>
                    <FormControl fullWidth>
                      <InputLabel>Novo Líder</InputLabel>
                      <Select
                        value={selectedLeader}
                        onChange={(e) => setSelectedLeader(e.target.value)}
                        label="Novo Líder"
                        startAdornment={<SwapIcon sx={{ mr: 1, color: 'text.secondary' }} />}
                      >
                        {availableLeaders.map((leader) => (
                          <MenuItem key={leader.id} value={leader.id}>
                            <Box>
                              <Typography variant="body2">
                                {leader.name}
                                {leader.id === currentUser?.id && ' (Você)'}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {leader.hierarchicalRole} - {leader.neighborhood}, {leader.city}
                              </Typography>
                            </Box>
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </Box>
                )}
              </>
            )}
          </>
        )}
      </DialogContent>
      
      <DialogActions>
        <Button onClick={handleClose} disabled={loading}>
          Cancelar
        </Button>
        <Button
          onClick={handleConfirm}
          color={currentActionLabel.color}
          variant="contained"
          disabled={loading || loadingData || (actionType === 'reallocate' && !selectedLeader)}
          startIcon={loading ? <CircularProgress size={20} /> : null}
        >
          {loading ? 'Processando...' : `Confirmar ${currentActionLabel.action.charAt(0).toUpperCase() + currentActionLabel.action.slice(1)}`}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default SupporterActionConfirmDialog;