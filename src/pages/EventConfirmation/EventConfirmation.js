import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  Card,
  CardContent,
  Button,
  Alert,
  CircularProgress,
  Chip,
  Divider,
  Grid,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Snackbar,
  LinearProgress
} from '@mui/material';
import {
  Event as EventIcon,
  LocationOn as LocationIcon,
  AccessTime as TimeIcon,
  Person as PersonIcon,
  Check as CheckIcon,
  Close as CloseIcon,
  Phone as PhoneIcon,
  Group as GroupIcon
} from '@mui/icons-material';
import { useParams, useSearchParams } from 'react-router-dom';
import { agendaService } from '../../services/agendaService';

function EventConfirmation() {
  const { eventId } = useParams();
  const [searchParams] = useSearchParams();
  const participantId = searchParams.get('participant');
  const token = searchParams.get('token');
  
  const [event, setEvent] = useState(null);
  const [participant, setParticipant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [confirming, setConfirming] = useState(false);
  const [confirmed, setConfirmed] = useState(null);
  const [error, setError] = useState(null);
  const [contactDialogOpen, setContactDialogOpen] = useState(false);
  const [contactForm, setContactForm] = useState({
    name: '',
    phone: '',
    message: ''
  });
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success'
  });
  const [companions, setCompanions] = useState(0);
  const [showCompanionInput, setShowCompanionInput] = useState(false);
  const [eventTotals, setEventTotals] = useState(null);

  useEffect(() => {
    loadEventData();
  }, [eventId, participantId]);

  const loadEventData = async () => {
    try {
      setLoading(true);
      const eventData = await agendaService.getEventById(eventId);
      
      if (!eventData) {
        setError('Evento não encontrado');
        return;
      }

      setEvent(eventData);
      
      // Carregar totais do evento
      const totals = agendaService.calculateEventTotals(eventId);
      setEventTotals(totals);
      
      if (participantId) {
        const participantData = eventData.participants?.find(
          p => p.id === parseInt(participantId)
        );
        
        if (participantData) {
          setParticipant(participantData);
          setConfirmed(participantData.confirmed);
          setCompanions(participantData.companions || 0);
        } else {
          setError('Participante não encontrado neste evento');
        }
      }
    } catch (error) {
      console.error('Erro ao carregar evento:', error);
      setError('Erro ao carregar informações do evento');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmation = async (willAttend) => {
    if (!participant) {
      setContactDialogOpen(true);
      return;
    }

    if (willAttend && !showCompanionInput) {
      setShowCompanionInput(true);
      return;
    }

    try {
      setConfirming(true);
      await agendaService.confirmParticipation(eventId, participant.id, willAttend, companions, 'normal');
      setConfirmed(willAttend);
      
      // Recarregar totais do evento
      const totals = agendaService.calculateEventTotals(eventId);
      setEventTotals(totals);
      
      showSnackbar(
        willAttend 
          ? `Presença confirmada com sucesso! ${companions > 0 ? `Você e mais ${companions} acompanhante(s).` : ''}` 
          : 'Presença cancelada. Obrigado por avisar!',
        'success'
      );
      setShowCompanionInput(false);
    } catch (error) {
      console.error('Erro ao confirmar presença:', error);
      showSnackbar('Erro ao confirmar presença. Tente novamente.', 'error');
    } finally {
      setConfirming(false);
    }
  };

  const handleContactSubmit = async () => {
    try {
      // Aqui você pode implementar o envio do contato para o responsável
      console.log('Contato enviado:', contactForm);
      setContactDialogOpen(false);
      showSnackbar('Sua mensagem foi enviada para o responsável!', 'success');
      setContactForm({ name: '', phone: '', message: '' });
    } catch (error) {
      showSnackbar('Erro ao enviar mensagem. Tente novamente.', 'error');
    }
  };

  const showSnackbar = (message, severity = 'success') => {
    setSnackbar({
      open: true,
      message,
      severity
    });
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('pt-BR', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const openWhatsApp = (phone, message) => {
    const cleanPhone = phone.replace(/\D/g, '');
    const whatsappUrl = `https://wa.me/55${cleanPhone}?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, '_blank');
  };

  if (loading) {
    return (
      <Box sx={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '100vh',
        bgcolor: '#f5f5f5'
      }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '100vh',
        bgcolor: '#f5f5f5',
        p: 3
      }}>
        <Paper sx={{ p: 4, maxWidth: 400, textAlign: 'center' }}>
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
          <Typography variant="body2" color="text.secondary">
            Se você acredita que isso é um erro, entre em contato com a equipe da campanha.
          </Typography>
        </Paper>
      </Box>
    );
  }

  return (
    <Box sx={{ 
      minHeight: '100vh', 
      bgcolor: '#f5f5f5', 
      py: 4,
      px: 2
    }}>
      <Box sx={{ maxWidth: 600, mx: 'auto' }}>
        {/* Header */}
        <Paper sx={{ p: 3, mb: 3, textAlign: 'center' }}>
          <Typography variant="h4" gutterBottom color="primary">
            Confirmação de Presença
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Confirme sua participação no evento abaixo
          </Typography>
        </Paper>

        {/* Event Details */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
              <EventIcon color="primary" sx={{ mr: 1 }} />
              <Typography variant="h5" component="h1">
                {event.title}
              </Typography>
            </Box>
            
            <Typography variant="body1" sx={{ mb: 3 }} color="text.secondary">
              {event.description}
            </Typography>
            
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                  <TimeIcon sx={{ fontSize: 20, mr: 1, color: 'text.secondary' }} />
                  <Box>
                    <Typography variant="body2" fontWeight="bold">
                      {formatDate(event.date)}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {event.time} {event.endTime && `às ${event.endTime}`}
                    </Typography>
                  </Box>
                </Box>
              </Grid>
              
              <Grid item xs={12} sm={6}>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                  <LocationIcon sx={{ fontSize: 20, mr: 1, color: 'text.secondary' }} />
                  <Box>
                    <Typography variant="body2" fontWeight="bold">
                      {event.location?.address || 'Endereço não informado'}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {event.location?.neighborhood || ''}{event.location?.neighborhood && event.location?.region ? ' - ' : ''}{event.location?.region || ''}
                    </Typography>
                  </Box>
                </Box>
              </Grid>
              
              <Grid item xs={12}>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <PersonIcon sx={{ fontSize: 20, mr: 1, color: 'text.secondary' }} />
                  <Box sx={{ flexGrow: 1 }}>
                    <Typography variant="body2" fontWeight="bold">
                      Responsável: {event.responsible.name}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {event.responsible.role}
                    </Typography>
                  </Box>
                  <Button
                    size="small"
                    startIcon={<PhoneIcon />}
                    onClick={() => openWhatsApp(
                      event.responsible.phone,
                      `Olá ${event.responsible.name}, tenho uma dúvida sobre o evento "${event.title}" do dia ${formatDate(event.date)}.`
                    )}
                  >
                    Contato
                  </Button>
                </Box>
              </Grid>
            </Grid>
          </CardContent>
        </Card>

        {/* Event Totals */}
        {eventTotals && (
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center' }}>
                <GroupIcon sx={{ mr: 1 }} />
                Informações de Participação
              </Typography>
              
              <Grid container spacing={2}>
                <Grid item xs={6} sm={3}>
                  <Box sx={{ textAlign: 'center', p: 2, bgcolor: 'primary.light', borderRadius: 1 }}>
                    <Typography variant="h4" color="primary.contrastText" fontWeight="bold">
                      {eventTotals.totalConfirmed}
                    </Typography>
                    <Typography variant="body2" color="primary.contrastText">
                      Confirmados
                    </Typography>
                  </Box>
                </Grid>
                
                <Grid item xs={6} sm={3}>
                  <Box sx={{ textAlign: 'center', p: 2, bgcolor: 'success.light', borderRadius: 1 }}>
                    <Typography variant="h4" color="success.contrastText" fontWeight="bold">
                      {eventTotals.availableSpots}
                    </Typography>
                    <Typography variant="body2" color="success.contrastText">
                      Vagas Restantes
                    </Typography>
                  </Box>
                </Grid>
                
                <Grid item xs={6} sm={3}>
                  <Box sx={{ textAlign: 'center', p: 2, bgcolor: 'info.light', borderRadius: 1 }}>
                    <Typography variant="h4" color="info.contrastText" fontWeight="bold">
                      {eventTotals.totalExpected}
                    </Typography>
                    <Typography variant="body2" color="info.contrastText">
                      Capacidade Total
                    </Typography>
                  </Box>
                </Grid>
                
                <Grid item xs={6} sm={3}>
                  <Box sx={{ textAlign: 'center', p: 2, bgcolor: 'warning.light', borderRadius: 1 }}>
                    <Typography variant="h4" color="warning.contrastText" fontWeight="bold">
                      {eventTotals.confirmedParticipants}
                    </Typography>
                    <Typography variant="body2" color="warning.contrastText">
                      Pessoas Confirmadas
                    </Typography>
                  </Box>
                </Grid>
              </Grid>
              
              <Box sx={{ mt: 2 }}>
                <LinearProgress 
                  variant="determinate" 
                  value={(eventTotals.totalConfirmed / eventTotals.totalExpected) * 100}
                  sx={{ height: 8, borderRadius: 4 }}
                />
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1, textAlign: 'center' }}>
                  {Math.round((eventTotals.totalConfirmed / eventTotals.totalExpected) * 100)}% da capacidade ocupada
                </Typography>
              </Box>
            </CardContent>
          </Card>
        )}

        {/* Confirmation Status */}
        {participant && (
          <Paper sx={{ p: 3, mb: 3, textAlign: 'center' }}>
            <Typography variant="h6" gutterBottom>
              Olá, {participant.name}!
            </Typography>
            
            {confirmed === true && (
              <Alert severity="success" sx={{ mb: 2 }}>
                <Typography variant="body1">
                  ✅ Sua presença está confirmada!
                </Typography>
              </Alert>
            )}
            
            {confirmed === false && (
              <Alert severity="info" sx={{ mb: 2 }}>
                <Typography variant="body1">
                  ❌ Você informou que não poderá comparecer.
                </Typography>
              </Alert>
            )}
            
            {confirmed === null && (
              <Alert severity="warning" sx={{ mb: 2 }}>
                <Typography variant="body1">
                  ⏳ Aguardando sua confirmação de presença.
                </Typography>
              </Alert>
            )}
          </Paper>
        )}

        {/* Confirmation Buttons */}
        <Paper sx={{ p: 3, textAlign: 'center' }}>
          <Typography variant="h6" gutterBottom>
            {participant ? 'Alterar Confirmação' : 'Confirmar Presença'}
          </Typography>
          
          {showCompanionInput && (
            <Box sx={{ mb: 3, p: 2, bgcolor: '#f5f5f5', borderRadius: 1 }}>
              <Typography variant="h6" gutterBottom>
                Quantas pessoas irão com você?
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Informe o número de acompanhantes (não inclua você mesmo)
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, justifyContent: 'center' }}>
                <Button
                  variant="outlined"
                  onClick={() => setCompanions(Math.max(0, companions - 1))}
                  disabled={companions <= 0}
                >
                  -
                </Button>
                <TextField
                  type="number"
                  value={companions}
                  onChange={(e) => setCompanions(Math.max(0, parseInt(e.target.value) || 0))}
                  inputProps={{ min: 0, max: 10, style: { textAlign: 'center' } }}
                  sx={{ width: 80 }}
                />
                <Button
                  variant="outlined"
                  onClick={() => setCompanions(Math.min(10, companions + 1))}
                  disabled={companions >= 10}
                >
                  +
                </Button>
              </Box>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1, textAlign: 'center' }}>
                Total de pessoas: {companions + 1} (você + {companions} acompanhante{companions !== 1 ? 's' : ''})
              </Typography>
            </Box>
          )}

          <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center', mt: 2 }}>
            {showCompanionInput ? (
              <>
                <Button
                  variant="outlined"
                  onClick={() => {
                    setShowCompanionInput(false);
                    setCompanions(0);
                  }}
                  sx={{ minWidth: 150 }}
                >
                  Voltar
                </Button>
                <Button
                  variant="contained"
                  color="success"
                  size="large"
                  startIcon={<CheckIcon />}
                  onClick={() => handleConfirmation(true)}
                  disabled={confirming}
                  sx={{ minWidth: 150 }}
                >
                  {confirming ? <CircularProgress size={20} /> : 'Confirmar Presença'}
                </Button>
              </>
            ) : (
              <>
                <Button
                  variant="contained"
                  color="success"
                  size="large"
                  startIcon={<CheckIcon />}
                  onClick={() => handleConfirmation(true)}
                  disabled={confirming}
                  sx={{ minWidth: 150 }}
                >
                  {confirming ? <CircularProgress size={20} /> : 'Vou Participar'}
                </Button>
                
                <Button
                  variant="outlined"
                  color="error"
                  size="large"
                  startIcon={<CloseIcon />}
                  onClick={() => handleConfirmation(false)}
                  disabled={confirming}
                  sx={{ minWidth: 150 }}
                >
                  Não Posso Ir
                </Button>
              </>
            )}
          </Box>
          
          {!participant && (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
              Não está na lista? Clique em "Vou Participar" para se inscrever.
            </Typography>
          )}
        </Paper>

        {/* Additional Info */}
        {event.notes && (
          <Paper sx={{ p: 3, mt: 3 }}>
            <Typography variant="h6" gutterBottom>
              Informações Importantes
            </Typography>
            <Typography variant="body2">
              {event.notes}
            </Typography>
          </Paper>
        )}
      </Box>

      {/* Contact Dialog */}
      <Dialog
        open={contactDialogOpen}
        onClose={() => setContactDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          Confirmar Presença
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ mb: 3 }}>
            Para confirmar sua presença, precisamos de algumas informações:
          </Typography>
          
          <TextField
            fullWidth
            label="Seu Nome"
            value={contactForm.name}
            onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
            sx={{ mb: 2 }}
          />
          
          <TextField
            fullWidth
            label="Telefone (WhatsApp)"
            value={contactForm.phone}
            onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
            sx={{ mb: 2 }}
          />
          
          <TextField
            fullWidth
            label="Mensagem (opcional)"
            multiline
            rows={3}
            value={contactForm.message}
            onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
            placeholder="Alguma observação ou dúvida sobre o evento..."
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setContactDialogOpen(false)}>
            Cancelar
          </Button>
          <Button 
            onClick={handleContactSubmit}
            variant="contained"
            disabled={!contactForm.name || !contactForm.phone}
          >
            Confirmar Presença
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
      >
        <Alert
          onClose={() => setSnackbar({ ...snackbar, open: false })}
          severity={snackbar.severity}
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}

export default EventConfirmation;