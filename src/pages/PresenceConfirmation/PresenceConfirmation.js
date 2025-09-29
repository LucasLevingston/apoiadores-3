import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Button,
  Alert,
  CircularProgress,
  Container,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Divider
} from '@mui/material';
import {
  CheckCircle as CheckCircleIcon,
  Event as EventIcon,
  LocationOn as LocationIcon,
  Schedule as ScheduleIcon
} from '@mui/icons-material';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import agendaService from '../../services/agendaService';
import presenceService from '../../services/presenceService';

const PresenceConfirmation = () => {
  const { eventId } = useParams();
  const [searchParams] = useSearchParams();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState('');
  const [validationError, setValidationError] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    cpf: '',
    guestsCount: 0
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadEvent();
  }, [eventId]);

  const loadEvent = async () => {
    try {
      setLoading(true);
      const events = await agendaService.getEvents();
      const foundEvent = events.find(e => e.id === parseInt(eventId));
      
      if (foundEvent) {
        setEvent(foundEvent);
        validateEventAccess(foundEvent);
      } else {
        setError('Evento não encontrado');
      }
    } catch (error) {
      console.error('Erro ao carregar evento:', error);
      setError('Erro ao carregar evento');
    } finally {
      setLoading(false);
    }
  };

  const validateEventAccess = (event) => {
    const qrDate = searchParams.get('date');
    const qrLocation = searchParams.get('location');
    
    if (!qrDate || !qrLocation) {
      setValidationError('QR Code inválido: informações de data e local não encontradas.');
      return;
    }

    // Validar data do evento
    const eventDate = format(new Date(event.date), 'yyyy-MM-dd');
    if (qrDate !== eventDate) {
      setValidationError('Este QR Code é válido apenas para a data do evento.');
      return;
    }

    // Validar local do evento
    const eventLocation = encodeURIComponent(event.location || 'Local não informado');
    if (qrLocation !== eventLocation) {
      setValidationError('Este QR Code é válido apenas para o local específico do evento.');
      return;
    }

    // Validar se é o dia do evento
    const today = format(new Date(), 'yyyy-MM-dd');
    if (qrDate !== today) {
      setValidationError('A confirmação de presença só é válida no dia do evento.');
      return;
    }

    setValidationError('');
  };

  const confirmPresence = async () => {
    if (!formData.name.trim() || !formData.cpf.trim()) {
      setError('Nome e CPF são obrigatórios');
      return;
    }

    try {
      setSubmitting(true);
      setError('');

      const participantData = {
        participantId: `${eventId}_${formData.cpf}`,
        name: formData.name.trim(),
        cpf: formData.cpf.trim(),
        guestsCount: formData.guestsCount,
        location: decodeURIComponent(searchParams.get('location') || ''),
        eventDate: searchParams.get('date')
      };

      await presenceService.registerPresence(eventId, participantData);
      setConfirmed(true);
    } catch (error) {
      console.error('Erro ao registrar presença:', error);
      setError('Erro ao registrar presença. Tente novamente.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  if (loading) {
    return (
      <Container maxWidth="sm" sx={{ mt: 4, textAlign: 'center' }}>
        <CircularProgress />
        <Typography variant="h6" sx={{ mt: 2 }}>
          Carregando evento...
        </Typography>
      </Container>
    );
  }

  if (error) {
    return (
      <Container maxWidth="sm" sx={{ mt: 4 }}>
        <Alert severity="error">
          {error}
        </Alert>
      </Container>
    );
  }

  if (validationError) {
    return (
      <Container maxWidth="sm" sx={{ mt: 4 }}>
        <Alert severity="warning">
          {validationError}
        </Alert>
        <Typography variant="body2" sx={{ mt: 2, textAlign: 'center' }}>
          Certifique-se de estar usando o QR Code correto e no dia e local do evento.
        </Typography>
      </Container>
    );
  }

  if (!event) {
    return (
      <Container maxWidth="sm" sx={{ mt: 4 }}>
        <Alert severity="warning">
          Evento não encontrado
        </Alert>
      </Container>
    );
  }

  return (
    <Container maxWidth="sm" sx={{ mt: 4 }}>
      <Card>
        <CardContent sx={{ textAlign: 'center', p: 4 }}>
          {confirmed ? (
            <>
              <CheckCircleIcon 
                sx={{ fontSize: 80, color: 'success.main', mb: 2 }} 
              />
              <Typography variant="h4" gutterBottom color="success.main">
                Presença Confirmada!
              </Typography>
              <Typography variant="body1" color="text.secondary">
                Sua presença foi registrada com sucesso.
              </Typography>
            </>
          ) : (
            <>
              <EventIcon 
                sx={{ fontSize: 60, color: 'primary.main', mb: 2 }} 
              />
              <Typography variant="h4" gutterBottom>
                Confirmar Presença
              </Typography>
              
              <Box sx={{ mt: 3, mb: 3 }}>
                <Typography variant="h6" gutterBottom>
                  {event.title}
                </Typography>
                
                <Box display="flex" alignItems="center" justifyContent="center" mb={1}>
                  <ScheduleIcon fontSize="small" sx={{ mr: 1, color: 'text.secondary' }} />
                  <Typography variant="body2" color="text.secondary">
                    {format(new Date(event.date), 'dd/MM/yyyy HH:mm', { locale: ptBR })}
                  </Typography>
                </Box>
                
                {event.location && (
                  <Box display="flex" alignItems="center" justifyContent="center" mb={1}>
                    <LocationIcon fontSize="small" sx={{ mr: 1, color: 'text.secondary' }} />
                    <Typography variant="body2" color="text.secondary">
                      {typeof event.location === 'string' ? event.location : event.location.address || 'Local não informado'}
                    </Typography>
                  </Box>
                )}
                
                {event.description && (
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
                    {event.description}
                  </Typography>
                )}
              </Box>

              <Divider sx={{ my: 3 }} />

              <Typography variant="h6" sx={{ mb: 2, textAlign: 'left' }}>
                Dados do Participante
              </Typography>

              <Box sx={{ mb: 2, textAlign: 'left' }}>
                <TextField
                  fullWidth
                  label="Nome Completo"
                  value={formData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  required
                  variant="outlined"
                  sx={{ mb: 2 }}
                />

                <TextField
                  fullWidth
                  label="CPF"
                  value={formData.cpf}
                  onChange={(e) => handleInputChange('cpf', e.target.value)}
                  required
                  variant="outlined"
                  placeholder="000.000.000-00"
                  sx={{ mb: 2 }}
                />

                <FormControl fullWidth sx={{ mb: 2 }}>
                  <InputLabel>Quantidade de Convidados</InputLabel>
                  <Select
                    value={formData.guestsCount}
                    onChange={(e) => handleInputChange('guestsCount', e.target.value)}
                    label="Quantidade de Convidados"
                  >
                    {[...Array(11)].map((_, i) => (
                      <MenuItem key={i} value={i}>
                        {i} {i === 1 ? 'convidado' : 'convidados'}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Box>
              
              <Button
                variant="contained"
                size="large"
                onClick={confirmPresence}
                disabled={!!validationError || submitting}
                sx={{ mt: 2, px: 4 }}
                fullWidth
              >
                {submitting ? (
                  <CircularProgress size={24} color="inherit" />
                ) : (
                  'Confirmar Presença'
                )}
              </Button>
              
              <Typography variant="caption" display="block" sx={{ mt: 2, color: 'text.secondary' }}>
                Preencha seus dados e confirme sua presença no evento
              </Typography>
            </>
          )}
        </CardContent>
      </Card>
    </Container>
  );
};

export default PresenceConfirmation;