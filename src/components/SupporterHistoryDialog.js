import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Box,
  Chip,
  Paper,
  Grid,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  IconButton,
  Tooltip,
  CircularProgress,
  Alert,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Divider
} from '@mui/material';
import {
  Close as CloseIcon,
  History as HistoryIcon,
  Person as PersonIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Block as BlockIcon,
  Add as AddIcon,
  SwapHoriz as SwapIcon,
  Download as DownloadIcon,
  ExpandMore as ExpandMoreIcon,
  Refresh as RefreshIcon
} from '@mui/icons-material';
import { historyService, ACTION_TYPES, ACTION_LABELS } from '../services/historyService';

const SupporterHistoryDialog = ({ open, supporter, onClose }) => {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({
    actionType: '',
    dateFrom: '',
    dateTo: '',
    performedBy: ''
  });
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  // Carregar histórico quando o dialog abrir
  useEffect(() => {
    if (open && supporter) {
      loadHistory();
    }
  }, [open, supporter, filters, page]);

  const loadHistory = async () => {
    if (!supporter) return;

    try {
      setLoading(true);
      setError(null);

      const options = {
        ...filters,
        page,
        limit: 10
      };

      const response = await historyService.getSupporterHistory(supporter.id, options);
      setHistory(response.data);
      setTotalPages(response.totalPages);
    } catch (err) {
      setError('Erro ao carregar histórico do apoiador');
      console.error('Erro ao carregar histórico:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (field, value) => {
    setFilters(prev => ({
      ...prev,
      [field]: value
    }));
    setPage(0); // Reset para primeira página
  };

  const handleExportHistory = async () => {
    try {
      const csvContent = await historyService.exportHistoryToCSV({
        supporterId: supporter.id,
        ...filters
      });

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `historico_${supporter.name}_${new Date().toISOString().split('T')[0]}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      setError('Erro ao exportar histórico');
    }
  };

  const getActionIcon = (actionType) => {
    const iconProps = { fontSize: 'small' };
    
    switch (actionType) {
      case ACTION_TYPES.CREATE:
        return <AddIcon {...iconProps} />;
      case ACTION_TYPES.UPDATE:
        return <EditIcon {...iconProps} />;
      case ACTION_TYPES.DELETE:
        return <DeleteIcon {...iconProps} />;
      case ACTION_TYPES.INACTIVATE:
        return <BlockIcon {...iconProps} />;
      case ACTION_TYPES.SUBORDINATION_CHANGE:
      case ACTION_TYPES.REALLOCATION:
        return <SwapIcon {...iconProps} />;
      default:
        return <HistoryIcon {...iconProps} />;
    }
  };

  const getActionColor = (actionType) => {
    switch (actionType) {
      case ACTION_TYPES.CREATE:
        return 'success';
      case ACTION_TYPES.UPDATE:
        return 'info';
      case ACTION_TYPES.DELETE:
        return 'error';
      case ACTION_TYPES.INACTIVATE:
        return 'warning';
      case ACTION_TYPES.SUBORDINATION_CHANGE:
      case ACTION_TYPES.REALLOCATION:
        return 'secondary';
      default:
        return 'default';
    }
  };

  const formatChangeValue = (value) => {
    if (value === null || value === undefined) {
      return 'vazio';
    }
    if (typeof value === 'object' && value.name) {
      return value.name;
    }
    if (typeof value === 'boolean') {
      return value ? 'Sim' : 'Não';
    }
    return String(value);
  };

  const renderChanges = (changes) => {
    if (!changes || Object.keys(changes).length === 0) {
      return <Typography variant="body2" color="text.secondary">Nenhuma alteração registrada</Typography>;
    }

    const formattedChanges = historyService.formatChangesForDisplay(changes);

    return (
      <Box sx={{ mt: 1 }}>
        {formattedChanges.map((change, index) => (
          <Box key={index} sx={{ mb: 1 }}>
            <Typography variant="body2" fontWeight="medium">
              {change.displayField}:
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, ml: 1 }}>
              <Chip 
                label={formatChangeValue(change.oldValue)} 
                size="small" 
                variant="outlined" 
                color="error"
              />
              <Typography variant="body2">→</Typography>
              <Chip 
                label={formatChangeValue(change.newValue)} 
                size="small" 
                variant="outlined" 
                color="success"
              />
            </Box>
          </Box>
        ))}
      </Box>
    );
  };

  return (
    <Dialog 
      open={open} 
      onClose={onClose} 
      maxWidth="md" 
      fullWidth
      PaperProps={{
        sx: { height: '80vh' }
      }}
    >
      <DialogTitle>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <HistoryIcon />
            <Typography variant="h6">
              Histórico de Alterações
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Tooltip title="Exportar histórico">
              <IconButton onClick={handleExportHistory} size="small">
                <DownloadIcon />
              </IconButton>
            </Tooltip>
            <Tooltip title="Atualizar">
              <IconButton onClick={loadHistory} size="small">
                <RefreshIcon />
              </IconButton>
            </Tooltip>
            <IconButton onClick={onClose} size="small">
              <CloseIcon />
            </IconButton>
          </Box>
        </Box>
        {supporter && (
          <Typography variant="subtitle2" color="text.secondary">
            {supporter.name} - {supporter.role}
          </Typography>
        )}
      </DialogTitle>

      <DialogContent dividers>
        {/* Filtros */}
        <Accordion sx={{ mb: 2 }}>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Typography variant="subtitle1">Filtros</Typography>
          </AccordionSummary>
          <AccordionDetails>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6} md={3}>
                <FormControl fullWidth size="small">
                  <InputLabel>Tipo de Ação</InputLabel>
                  <Select
                    value={filters.actionType}
                    label="Tipo de Ação"
                    onChange={(e) => handleFilterChange('actionType', e.target.value)}
                  >
                    <MenuItem value="">Todos</MenuItem>
                    {Object.entries(ACTION_LABELS).map(([key, label]) => (
                      <MenuItem key={key} value={key}>{label}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <TextField
                  fullWidth
                  size="small"
                  label="Data Inicial"
                  type="date"
                  value={filters.dateFrom}
                  onChange={(e) => handleFilterChange('dateFrom', e.target.value)}
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <TextField
                  fullWidth
                  size="small"
                  label="Data Final"
                  type="date"
                  value={filters.dateTo}
                  onChange={(e) => handleFilterChange('dateTo', e.target.value)}
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <TextField
                  fullWidth
                  size="small"
                  label="Realizado por"
                  value={filters.performedBy}
                  onChange={(e) => handleFilterChange('performedBy', e.target.value)}
                  placeholder="Nome do usuário"
                />
              </Grid>
            </Grid>
          </AccordionDetails>
        </Accordion>

        {/* Conteúdo do histórico */}
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <CircularProgress />
          </Box>
        ) : history.length === 0 ? (
          <Box sx={{ textAlign: 'center', py: 4 }}>
            <HistoryIcon sx={{ fontSize: 48, color: 'text.secondary', mb: 2 }} />
            <Typography variant="h6" color="text.secondary">
              Nenhum histórico encontrado
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Não há registros de alterações para este apoiador com os filtros aplicados.
            </Typography>
          </Box>
        ) : (
          <Box sx={{ position: 'relative' }}>
            {history.map((entry, index) => (
              <Box key={entry.id} sx={{ display: 'flex', mb: 2 }}>
                {/* Timeline dot and connector */}
                <Box sx={{ 
                  display: 'flex', 
                  flexDirection: 'column', 
                  alignItems: 'center',
                  mr: 2,
                  minWidth: 40
                }}>
                  <Box sx={{
                    width: 32,
                    height: 32,
                    borderRadius: '50%',
                    backgroundColor: getActionColor(entry.action) === 'primary' ? 'primary.main' : 
                                   getActionColor(entry.action) === 'success' ? 'success.main' :
                                   getActionColor(entry.action) === 'warning' ? 'warning.main' :
                                   getActionColor(entry.action) === 'error' ? 'error.main' : 'grey.500',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'white'
                  }}>
                    {getActionIcon(entry.action)}
                  </Box>
                  {index < history.length - 1 && (
                    <Box sx={{
                      width: 2,
                      height: 40,
                      backgroundColor: 'grey.300',
                      mt: 1
                    }} />
                  )}
                </Box>
                
                {/* Timeline content */}
                <Box sx={{ flex: 1 }}>
                  <Paper sx={{ p: 2, mb: 2 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                      <Box>
                        <Typography variant="subtitle1" fontWeight="medium">
                          {ACTION_LABELS[entry.action] || entry.action}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {entry.description}
                        </Typography>
                      </Box>
                      <Chip 
                        label={entry.timestamp.toLocaleString('pt-BR')} 
                        size="small" 
                        variant="outlined"
                      />
                    </Box>
                    
                    {renderChanges(entry.changes)}
                    
                    <Divider sx={{ my: 1 }} />
                    
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <PersonIcon fontSize="small" color="action" />
                      <Typography variant="body2" color="text.secondary">
                        {entry.performedBy.name} ({entry.performedBy.role})
                      </Typography>
                    </Box>
                  </Paper>
                </Box>
              </Box>
            ))}
          </Box>
        )}

        {/* Paginação */}
        {totalPages > 1 && (
          <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}>
            <Button
              disabled={page === 0}
              onClick={() => setPage(page - 1)}
              sx={{ mr: 1 }}
            >
              Anterior
            </Button>
            <Typography variant="body2" sx={{ mx: 2, alignSelf: 'center' }}>
              Página {page + 1} de {totalPages}
            </Typography>
            <Button
              disabled={page >= totalPages - 1}
              onClick={() => setPage(page + 1)}
              sx={{ ml: 1 }}
            >
              Próxima
            </Button>
          </Box>
        )}
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose}>
          Fechar
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default SupporterHistoryDialog;