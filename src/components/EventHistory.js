import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Chip,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Grid,
  Divider,
  IconButton,
  Tooltip,
  Alert
} from '@mui/material';
import {
  History as HistoryIcon,
  Event as EventIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  CheckCircle as CheckCircleIcon, PersonAdd as PersonAddIcon,
  PersonRemove as PersonRemoveIcon,
  LocationOn as LocationOnIcon,
  Verified as VerifiedIcon,
  Download as DownloadIcon,
  Refresh as RefreshIcon
} from '@mui/icons-material';
import agendaService from '../services/agendaService';
import eventHistoryService, { HISTORY_ACTION_TYPES, LOCATION_VERIFICATION_STATUS } from '../services/eventHistoryService';

const EventHistory = ({ eventId, event, open, onClose }) => {
  const [history, setHistory] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (open && eventId) {
      loadHistory();
    }
  }, [open, eventId]);

  const loadHistory = async () => {
    setLoading(true);
    setError(null);
    try {
      const [historyData, statsData] = await Promise.all([
        eventHistoryService.getEventHistory(eventId),
        eventHistoryService.getEventHistoryStats(eventId)
      ]);
      setHistory(historyData);
      setStats(statsData);
    } catch (err) {
      setError('Erro ao carregar histórico do evento');
      console.error('Erro ao carregar histórico:', err);
    } finally {
      setLoading(false);
    }
  };

  const getActionIcon = (actionType) => {
    switch (actionType) {
      case HISTORY_ACTION_TYPES.EVENT_CREATED:
        return <EventIcon color="primary" />;
      case HISTORY_ACTION_TYPES.EVENT_UPDATED:
        return <EditIcon color="info" />;
      case HISTORY_ACTION_TYPES.EVENT_DELETED:
        return <DeleteIcon color="error" />;
      case HISTORY_ACTION_TYPES.STATUS_CHANGED:
        return <CheckCircleIcon color="success" />;
      case HISTORY_ACTION_TYPES.PARTICIPATION_CONFIRMED:
        return <PersonAddIcon color="success" />;
      case HISTORY_ACTION_TYPES.PARTICIPATION_CANCELLED:
        return <PersonRemoveIcon color="warning" />;
      case HISTORY_ACTION_TYPES.ARRIVAL_CONFIRMED:
        return <LocationOnIcon color="primary" />;
      case HISTORY_ACTION_TYPES.LOCATION_VERIFIED:
        return <VerifiedIcon color="success" />;
      default:
        return <HistoryIcon />;
    }
  };

  const getActionColor = (actionType) => {
    switch (actionType) {
      case HISTORY_ACTION_TYPES.EVENT_CREATED:
        return 'primary';
      case HISTORY_ACTION_TYPES.EVENT_UPDATED:
        return 'info';
      case HISTORY_ACTION_TYPES.EVENT_DELETED:
        return 'error';
      case HISTORY_ACTION_TYPES.STATUS_CHANGED:
        return 'success';
      case HISTORY_ACTION_TYPES.PARTICIPATION_CONFIRMED:
        return 'success';
      case HISTORY_ACTION_TYPES.PARTICIPATION_CANCELLED:
        return 'warning';
      case HISTORY_ACTION_TYPES.ARRIVAL_CONFIRMED:
        return 'primary';
      case HISTORY_ACTION_TYPES.LOCATION_VERIFIED:
        return 'success';
      default:
        return 'default';
    }
  };

  const formatTimestamp = (timestamp) => {
    return new Date(timestamp).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const renderLocationInfo = (entry) => {
    if (!entry.location) return null;

    const isVerified = entry.locationVerification === LOCATION_VERIFICATION_STATUS.VERIFIED;
    
    return (
      <Box sx={{ mt: 1, p: 1, bgcolor: 'grey.50', borderRadius: 1 }}>
        <Typography variant="caption" color="textSecondary">
          📍 Localização: {entry.location.latitude.toFixed(6)}, {entry.location.longitude.toFixed(6)}
        </Typography>
        {entry.details?.distance && (
          <Typography variant="caption" display="block" color="textSecondary">
            📏 Distância: {entry.details.distance}m do evento
          </Typography>
        )}
        <Chip
          size="small"
          label={isVerified ? 'Localização Verificada' : 'Localização Não Verificada'}
          color={isVerified ? 'success' : 'error'}
          variant="outlined"
          sx={{ mt: 0.5 }}
        />
      </Box>
    );
  };

  const renderDetails = (entry) => {
    if (!entry.details || Object.keys(entry.details).length === 0) return null;

    return (
      <Box sx={{ mt: 1 }}>
        {entry.details.companions !== undefined && (
          <Typography variant="caption" color="textSecondary" display="block">
            👥 Acompanhantes: {entry.details.companions}
          </Typography>
        )}
        {entry.details.changes && (
          <Box sx={{ mt: 0.5 }}>
            <Typography variant="caption" color="textSecondary">
              Alterações:
            </Typography>
            {Object.entries(entry.details.changes).map(([field, change]) => (
              <Typography key={field} variant="caption" display="block" sx={{ ml: 1 }}>
                • {field}: "{change.from}" → "{change.to}"
              </Typography>
            ))}
          </Box>
        )}
        {entry.details.oldStatus && entry.details.newStatus && (
          <Typography variant="caption" color="textSecondary" display="block">
            Status: {entry.details.oldStatus} → {entry.details.newStatus}
          </Typography>
        )}
        {entry.details.reason && (
          <Typography variant="caption" color="textSecondary" display="block">
            Motivo: {entry.details.reason}
          </Typography>
        )}
      </Box>
    );
  };

  const handleExportCSV = async () => {
    try {
      const csvData = await agendaService.exportEventHistoryCSV(eventId);
      const blob = new Blob([csvData], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `historico_evento_${eventId}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      setError('Erro ao exportar histórico');
      console.error('Erro ao exportar:', err);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>
        <Box display="flex" alignItems="center" justifyContent="space-between">
          <Box display="flex" alignItems="center">
            <HistoryIcon sx={{ mr: 1 }} />
            <Box display="flex" alignItems="center" gap={1}>
              {event && (
                <Chip
                  label={`#${event.sequentialNumber || event.id}`}
                  variant="outlined"
                  size="small"
                  sx={{ 
                    fontSize: '0.75rem',
                    height: '24px',
                    backgroundColor: 'primary.main',
                    color: 'white',
                    fontWeight: 'bold'
                  }}
                />
              )}
              <Typography variant="h6">
                Histórico do Evento {event ? `- ${event.title}` : ''}
              </Typography>
            </Box>
          </Box>
          <Box>
            <Tooltip title="Atualizar">
              <IconButton onClick={loadHistory} disabled={loading}>
                <RefreshIcon />
              </IconButton>
            </Tooltip>
            <Tooltip title="Exportar CSV">
              <IconButton onClick={handleExportCSV} disabled={loading}>
                <DownloadIcon />
              </IconButton>
            </Tooltip>
          </Box>
        </Box>
      </DialogTitle>
      
      <DialogContent>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {stats && (
          <Card sx={{ mb: 2 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Estatísticas do Evento
              </Typography>
              <Grid container spacing={2}>
                <Grid item xs={6} sm={3}>
                  <Typography variant="body2" color="textSecondary">
                    Total de Ações
                  </Typography>
                  <Typography variant="h6">
                    {stats.totalActions}
                  </Typography>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <Typography variant="body2" color="textSecondary">
                    Confirmações
                  </Typography>
                  <Typography variant="h6" color="success.main">
                    {stats.participationConfirmations}
                  </Typography>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <Typography variant="body2" color="textSecondary">
                    Chegadas
                  </Typography>
                  <Typography variant="h6" color="primary.main">
                    {stats.arrivalConfirmations}
                  </Typography>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <Typography variant="body2" color="textSecondary">
                    Loc. Verificadas
                  </Typography>
                  <Typography variant="h6" color="success.main">
                    {stats.verifiedArrivals}
                  </Typography>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        )}

        {loading ? (
          <Typography>Carregando histórico...</Typography>
        ) : history.length === 0 ? (
          <Typography color="textSecondary" textAlign="center" sx={{ py: 4 }}>
            Nenhuma ação registrada para este evento
          </Typography>
        ) : (
          <List>
            {history.map((entry, index) => (
              <React.Fragment key={entry.id}>
                <ListItem alignItems="flex-start">
                  <ListItemIcon>
                    {getActionIcon(entry.actionType)}
                  </ListItemIcon>
                  <ListItemText
                    primary={
                      <Box display="flex" alignItems="center" gap={1}>
                        <Typography variant="body1">
                          {entry.description}
                        </Typography>
                        <Chip
                          size="small"
                          label={entry.actionType ? entry.actionType.replace('_', ' ') : 'Ação'}
                          color={getActionColor(entry.actionType)}
                          variant="outlined"
                        />
                      </Box>
                    }
                    secondary={
                      <Box>
                        <Typography variant="caption" color="textSecondary">
                          {formatTimestamp(entry.timestamp)} • {entry.userName}
                        </Typography>
                        {renderDetails(entry)}
                        {renderLocationInfo(entry)}
                      </Box>
                    }
                  />
                </ListItem>
                {index < history.length - 1 && <Divider variant="inset" component="li" />}
              </React.Fragment>
            ))}
          </List>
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

export default EventHistory;