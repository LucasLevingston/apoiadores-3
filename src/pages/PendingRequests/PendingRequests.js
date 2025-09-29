import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Alert,
  Container,
  Grid,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  IconButton,
  Badge,
  Divider,
  CircularProgress,
  Paper
} from '@mui/material';
import {
  CheckCircle,
  Cancel,
  Person,
  Email,
  Phone,
  Badge as BadgeIcon,
  Refresh,
  Visibility,
  Schedule
} from '@mui/icons-material';
import { authService } from '../../services/authService';
import { useAuthStore } from '../../stores/authStore';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const PendingRequests = () => {
  const { user } = useAuthStore();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [viewDialog, setViewDialog] = useState(false);
  const [approveDialog, setApproveDialog] = useState(false);
  const [rejectDialog, setRejectDialog] = useState(false);
  const [rejectReason, setRejectReason] = useState('');

  useEffect(() => {
    loadPendingRequests();
  }, []);

  const loadPendingRequests = async () => {
    try {
      setLoading(true);
      setError('');
      const pendingRequests = await authService.getPendingRequests(user.id);
      setRequests(pendingRequests);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (requestId) => {
    try {
      setActionLoading(requestId);
      setError('');
      
      await authService.approveRegistrationRequest(requestId, user.id);
      setSuccess('Solicitação aprovada com sucesso! O usuário receberá um email com as credenciais.');
      
      // Recarregar lista
      await loadPendingRequests();
      setApproveDialog(false);
      setSelectedRequest(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async (requestId) => {
    if (!rejectReason.trim()) {
      setError('Motivo da rejeição é obrigatório');
      return;
    }

    try {
      setActionLoading(requestId);
      setError('');
      
      await authService.rejectRegistrationRequest(requestId, user.id, rejectReason);
      setSuccess('Solicitação rejeitada. O usuário foi notificado.');
      
      // Recarregar lista
      await loadPendingRequests();
      setRejectDialog(false);
      setSelectedRequest(null);
      setRejectReason('');
    } catch (err) {
      setError(err.message);
    } finally {
      setActionLoading(null);
    }
  };

  const openViewDialog = (request) => {
    setSelectedRequest(request);
    setViewDialog(true);
  };

  const openApproveDialog = (request) => {
    setSelectedRequest(request);
    setApproveDialog(true);
  };

  const openRejectDialog = (request) => {
    setSelectedRequest(request);
    setRejectDialog(true);
  };

  const formatCPF = (cpf) => {
    return cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
  };

  const formatPhone = (phone) => {
    if (!phone) return 'Não informado';
    return phone.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
  };

  const getTimeAgo = (date) => {
    return formatDistanceToNow(new Date(date), { 
      addSuffix: true, 
      locale: ptBR 
    });
  };

  if (loading) {
    return (
      <Container maxWidth="lg">
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
          <CircularProgress />
        </Box>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg">
      <Box sx={{ mt: 3, mb: 3 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Typography variant="h4" component="h1">
            Solicitações Pendentes
            {requests.length > 0 && (
              <Badge badgeContent={requests.length} color="primary" sx={{ ml: 2 }}>
                <Person />
              </Badge>
            )}
          </Typography>
          
          <Button
            variant="outlined"
            startIcon={<Refresh />}
            onClick={loadPendingRequests}
            disabled={loading}
          >
            Atualizar
          </Button>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}

        {success && (
          <Alert severity="success" sx={{ mb: 3 }}>
            {success}
          </Alert>
        )}

        {requests.length === 0 ? (
          <Paper sx={{ p: 4, textAlign: 'center' }}>
            <Schedule sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
            <Typography variant="h6" color="text.secondary">
              Nenhuma solicitação pendente
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Quando houver novas solicitações de cadastro, elas aparecerão aqui.
            </Typography>
          </Paper>
        ) : (
          <Grid container spacing={3}>
            {requests.map((request) => (
              <Grid item xs={12} md={6} lg={4} key={request.id}>
                <Card sx={{ height: '100%' }}>
                  <CardContent>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                      <Typography variant="h6" component="h2" noWrap>
                        {request.name}
                      </Typography>
                      <Chip 
                        label="Pendente" 
                        color="warning" 
                        size="small"
                      />
                    </Box>

                    <List dense>
                      <ListItem disablePadding>
                        <BadgeIcon sx={{ mr: 1, fontSize: 20, color: 'text.secondary' }} />
                        <ListItemText 
                          primary={formatCPF(request.cpf)}
                          secondary="CPF"
                        />
                      </ListItem>
                      
                      <ListItem disablePadding>
                        <Email sx={{ mr: 1, fontSize: 20, color: 'text.secondary' }} />
                        <ListItemText 
                          primary={request.email}
                          secondary="Email"
                          primaryTypographyProps={{ noWrap: true }}
                        />
                      </ListItem>
                      
                      <ListItem disablePadding>
                        <Phone sx={{ mr: 1, fontSize: 20, color: 'text.secondary' }} />
                        <ListItemText 
                          primary={formatPhone(request.phone)}
                          secondary="Telefone"
                        />
                      </ListItem>
                    </List>

                    <Divider sx={{ my: 2 }} />

                    <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 2 }}>
                      Solicitado {getTimeAgo(request.createdAt)}
                    </Typography>

                    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                      <Button
                        size="small"
                        startIcon={<Visibility />}
                        onClick={() => openViewDialog(request)}
                      >
                        Ver Detalhes
                      </Button>
                      
                      <Button
                        size="small"
                        variant="contained"
                        color="success"
                        startIcon={<CheckCircle />}
                        onClick={() => openApproveDialog(request)}
                        disabled={actionLoading === request.id}
                      >
                        Aprovar
                      </Button>
                      
                      <Button
                        size="small"
                        variant="outlined"
                        color="error"
                        startIcon={<Cancel />}
                        onClick={() => openRejectDialog(request)}
                        disabled={actionLoading === request.id}
                      >
                        Rejeitar
                      </Button>
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        )}

        {/* Dialog de Visualização */}
        <Dialog open={viewDialog} onClose={() => setViewDialog(false)} maxWidth="sm" fullWidth>
          <DialogTitle>Detalhes da Solicitação</DialogTitle>
          <DialogContent>
            {selectedRequest && (
              <Box>
                <Typography variant="h6" gutterBottom>
                  {selectedRequest.name}
                </Typography>
                
                <List>
                  <ListItem>
                    <BadgeIcon sx={{ mr: 2 }} />
                    <ListItemText 
                      primary="CPF"
                      secondary={formatCPF(selectedRequest.cpf)}
                    />
                  </ListItem>
                  
                  <ListItem>
                    <Email sx={{ mr: 2 }} />
                    <ListItemText 
                      primary="Email"
                      secondary={selectedRequest.email}
                    />
                  </ListItem>
                  
                  <ListItem>
                    <Phone sx={{ mr: 2 }} />
                    <ListItemText 
                      primary="Telefone"
                      secondary={formatPhone(selectedRequest.phone)}
                    />
                  </ListItem>
                  
                  <ListItem>
                    <Schedule sx={{ mr: 2 }} />
                    <ListItemText 
                      primary="Data da Solicitação"
                      secondary={new Date(selectedRequest.createdAt).toLocaleString('pt-BR')}
                    />
                  </ListItem>
                </List>
              </Box>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setViewDialog(false)}>Fechar</Button>
          </DialogActions>
        </Dialog>

        {/* Dialog de Aprovação */}
        <Dialog open={approveDialog} onClose={() => setApproveDialog(false)}>
          <DialogTitle>Confirmar Aprovação</DialogTitle>
          <DialogContent>
            <Typography>
              Tem certeza que deseja aprovar a solicitação de <strong>{selectedRequest?.name}</strong>?
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              Uma conta será criada automaticamente e o usuário receberá um email com uma senha temporária.
            </Typography>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setApproveDialog(false)}>Cancelar</Button>
            <Button 
              variant="contained" 
              color="success"
              onClick={() => handleApprove(selectedRequest?.id)}
              disabled={actionLoading === selectedRequest?.id}
            >
              {actionLoading === selectedRequest?.id ? <CircularProgress size={20} /> : 'Aprovar'}
            </Button>
          </DialogActions>
        </Dialog>

        {/* Dialog de Rejeição */}
        <Dialog open={rejectDialog} onClose={() => setRejectDialog(false)} maxWidth="sm" fullWidth>
          <DialogTitle>Rejeitar Solicitação</DialogTitle>
          <DialogContent>
            <Typography gutterBottom>
              Rejeitar a solicitação de <strong>{selectedRequest?.name}</strong>?
            </Typography>
            
            <TextField
              fullWidth
              multiline
              rows={3}
              label="Motivo da rejeição"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Explique o motivo da rejeição..."
              sx={{ mt: 2 }}
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setRejectDialog(false)}>Cancelar</Button>
            <Button 
              variant="contained" 
              color="error"
              onClick={() => handleReject(selectedRequest?.id)}
              disabled={actionLoading === selectedRequest?.id || !rejectReason.trim()}
            >
              {actionLoading === selectedRequest?.id ? <CircularProgress size={20} /> : 'Rejeitar'}
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    </Container>
  );
};

export default PendingRequests;