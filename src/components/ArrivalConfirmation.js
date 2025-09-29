import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  TextField,
  Box,
  Alert,
  CircularProgress,
  Stepper,
  Step,
  StepLabel,
  Card,
  CardContent,
  Chip,
  LinearProgress
} from '@mui/material';
import {
  LocationOn as LocationIcon,
  Person as PersonIcon,
  CheckCircle as CheckIcon,
  Warning as WarningIcon,
  MyLocation as MyLocationIcon
} from '@mui/icons-material';
import agendaService from '../services/agendaService';
import geolocationService, { GEOLOCATION_STATUS } from '../services/geolocationService';

const ArrivalConfirmation = ({ event, participant, open, onClose, onConfirmed }) => {
  const [activeStep, setActiveStep] = useState(0);
  const [companions, setCompanions] = useState(0);
  const [location, setLocation] = useState(null);
  const [locationStatus, setLocationStatus] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [locationVerification, setLocationVerification] = useState(null);

  const steps = ['Confirmar Acompanhantes', 'Verificar Localização', 'Confirmar Chegada'];

  useEffect(() => {
    if (open && participant) {
      setCompanions(participant.companions || 0);
      setActiveStep(0);
      setLocation(null);
      setLocationStatus(null);
      setError(null);
      setLocationVerification(null);
    }
  }, [open, participant]);

  const handleLocationRequest = async () => {
    setLoading(true);
    setError(null);
    setLocationStatus(null);

    try {
      // Verificar se geolocalização é suportada
      if (!geolocationService.isGeolocationSupported()) {
        throw new Error('Geolocalização não é suportada neste dispositivo');
      }

      // Solicitar permissão
      const permissionStatus = await geolocationService.requestLocationPermission();
      if (permissionStatus !== GEOLOCATION_STATUS.SUCCESS) {
        throw new Error('Permissão de localização negada');
      }

      // Obter localização atual
      const position = await geolocationService.getCurrentPosition();
      setLocation(position);
      setLocationStatus(GEOLOCATION_STATUS.SUCCESS);

      // Verificar se está próximo ao evento
      if (event.location) {
        const verification = await geolocationService.verifyLocation(
          position,
          event.location,
          100 // 100 metros de raio
        );
        setLocationVerification(verification);
      }

      setActiveStep(2);
    } catch (err) {
      setError(err.message);
      setLocationStatus(GEOLOCATION_STATUS.ERROR);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmArrival = async () => {
    setLoading(true);
    setError(null);

    try {
      await agendaService.confirmArrival(
        event.id,
        participant.id,
        companions,
        location
      );

      onConfirmed && onConfirmed({
        companions,
        location,
        verification: locationVerification
      });

      onClose();
    } catch (err) {
      setError('Erro ao confirmar chegada: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleNext = () => {
    if (activeStep === 0) {
      setActiveStep(1);
    } else if (activeStep === 1) {
      handleLocationRequest();
    }
  };

  const handleBack = () => {
    setActiveStep(activeStep - 1);
  };

  const renderStepContent = () => {
    switch (activeStep) {
      case 0:
        return (
          <Box>
            <Typography variant="h6" gutterBottom>
              Confirmar Número de Acompanhantes
            </Typography>
            <Typography variant="body2" color="textSecondary" sx={{ mb: 3 }}>
              Quantas pessoas estão chegando com você para este evento?
            </Typography>
            
            <TextField
              fullWidth
              type="number"
              label="Número de acompanhantes"
              value={companions}
              onChange={(e) => setCompanions(Math.max(0, parseInt(e.target.value) || 0))}
              inputProps={{ min: 0, max: 20 }}
              helperText="Não inclua você mesmo na contagem"
              sx={{ mb: 2 }}
            />

            <Card variant="outlined">
              <CardContent>
                <Box display="flex" alignItems="center" gap={1}>
                  <PersonIcon color="primary" />
                  <Typography variant="body1">
                    Total de pessoas: <strong>{companions + 1}</strong>
                  </Typography>
                </Box>
                <Typography variant="caption" color="textSecondary">
                  (Você + {companions} acompanhante{companions !== 1 ? 's' : ''})
                </Typography>
              </CardContent>
            </Card>
          </Box>
        );

      case 1:
        return (
          <Box>
            <Typography variant="h6" gutterBottom>
              Verificar Localização
            </Typography>
            <Typography variant="body2" color="textSecondary" sx={{ mb: 3 }}>
              Para confirmar sua chegada, precisamos verificar se você está no local do evento.
            </Typography>

            {event.location && (
              <Card variant="outlined" sx={{ mb: 2 }}>
                <CardContent>
                  <Box display="flex" alignItems="center" gap={1} sx={{ mb: 1 }}>
                    <LocationIcon color="primary" />
                    <Typography variant="subtitle1">Local do Evento</Typography>
                  </Box>
                  <Typography variant="body2">
                    📍 {event.location.address || 'Endereço não especificado'}
                  </Typography>
                  <Typography variant="caption" color="textSecondary">
                    Lat: {event.location.latitude}, Lng: {event.location.longitude}
                  </Typography>
                </CardContent>
              </Card>
            )}

            {loading && (
              <Box sx={{ mb: 2 }}>
                <LinearProgress />
                <Typography variant="body2" textAlign="center" sx={{ mt: 1 }}>
                  Obtendo sua localização...
                </Typography>
              </Box>
            )}

            {location && (
              <Card variant="outlined" sx={{ mb: 2 }}>
                <CardContent>
                  <Box display="flex" alignItems="center" gap={1} sx={{ mb: 1 }}>
                    <MyLocationIcon color="success" />
                    <Typography variant="subtitle1">Sua Localização</Typography>
                  </Box>
                  <Typography variant="body2">
                    📍 {geolocationService.formatCoordinates(location)}
                  </Typography>
                  
                  {locationVerification && (
                    <Box sx={{ mt: 1 }}>
                      <Chip
                        size="small"
                        label={
                          locationVerification.isWithinRadius
                            ? `Dentro do raio (${locationVerification.distance}m)`
                            : `Fora do raio (${locationVerification.distance}m)`
                        }
                        color={locationVerification.isWithinRadius ? 'success' : 'warning'}
                        icon={locationVerification.isWithinRadius ? <CheckIcon /> : <WarningIcon />}
                      />
                    </Box>
                  )}
                </CardContent>
              </Card>
            )}

            {!location && !loading && (
              <Alert severity="info" sx={{ mb: 2 }}>
                Clique em "Obter Localização" para verificar se você está no local do evento.
              </Alert>
            )}
          </Box>
        );

      case 2:
        return (
          <Box>
            <Typography variant="h6" gutterBottom>
              Confirmar Chegada
            </Typography>
            <Typography variant="body2" color="textSecondary" sx={{ mb: 3 }}>
              Revise as informações antes de confirmar sua chegada.
            </Typography>

            <Card variant="outlined" sx={{ mb: 2 }}>
              <CardContent>
                <Typography variant="subtitle1" gutterBottom>
                  Resumo da Chegada
                </Typography>
                
                <Box sx={{ mb: 1 }}>
                  <Typography variant="body2">
                    👤 <strong>Participante:</strong> {participant?.name}
                  </Typography>
                </Box>
                
                <Box sx={{ mb: 1 }}>
                  <Typography variant="body2">
                    👥 <strong>Total de pessoas:</strong> {companions + 1}
                  </Typography>
                </Box>

                {location && (
                  <Box sx={{ mb: 1 }}>
                    <Typography variant="body2">
                      📍 <strong>Localização:</strong> {geolocationService.formatCoordinates(location)}
                    </Typography>
                  </Box>
                )}

                {locationVerification && (
                  <Box sx={{ mb: 1 }}>
                    <Chip
                      size="small"
                      label={
                        locationVerification.isWithinRadius
                          ? 'Localização Verificada'
                          : 'Localização Não Verificada'
                      }
                      color={locationVerification.isWithinRadius ? 'success' : 'warning'}
                      variant="outlined"
                    />
                  </Box>
                )}

                <Typography variant="caption" color="textSecondary">
                  ⏰ Chegada será registrada em: {new Date().toLocaleString('pt-BR')}
                </Typography>
              </CardContent>
            </Card>

            {locationVerification && !locationVerification.isWithinRadius && (
              <Alert severity="warning" sx={{ mb: 2 }}>
                Você não está no local do evento. A chegada será registrada, mas a localização não será verificada.
              </Alert>
            )}
          </Box>
        );

      default:
        return null;
    }
  };

  const getStepActions = () => {
    switch (activeStep) {
      case 0:
        return (
          <>
            <Button onClick={onClose}>
              Cancelar
            </Button>
            <Button variant="contained" onClick={handleNext}>
              Próximo
            </Button>
          </>
        );

      case 1:
        return (
          <>
            <Button onClick={handleBack}>
              Voltar
            </Button>
            {!location ? (
              <Button
                variant="contained"
                onClick={handleLocationRequest}
                disabled={loading}
                startIcon={loading ? <CircularProgress size={20} /> : <MyLocationIcon />}
              >
                {loading ? 'Obtendo...' : 'Obter Localização'}
              </Button>
            ) : (
              <Button variant="contained" onClick={handleNext}>
                Próximo
              </Button>
            )}
          </>
        );

      case 2:
        return (
          <>
            <Button onClick={handleBack}>
              Voltar
            </Button>
            <Button
              variant="contained"
              onClick={handleConfirmArrival}
              disabled={loading}
              startIcon={loading ? <CircularProgress size={20} /> : <CheckIcon />}
            >
              {loading ? 'Confirmando...' : 'Confirmar Chegada'}
            </Button>
          </>
        );

      default:
        return null;
    }
  };

  if (!event || !participant) {
    return null;
  }

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        <Box display="flex" alignItems="center">
          <LocationIcon sx={{ mr: 1 }} />
          Confirmar Chegada ao Evento
        </Box>
      </DialogTitle>

      <DialogContent>
        <Box sx={{ mb: 3 }}>
          <Stepper activeStep={activeStep} alternativeLabel>
            {steps.map((label) => (
              <Step key={label}>
                <StepLabel>{label}</StepLabel>
              </Step>
            ))}
          </Stepper>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {renderStepContent()}
      </DialogContent>

      <DialogActions>
        {getStepActions()}
      </DialogActions>
    </Dialog>
  );
};

export default ArrivalConfirmation;