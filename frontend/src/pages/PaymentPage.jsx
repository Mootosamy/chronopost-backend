import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Alert, AlertDescription } from '../components/ui/alert';
import { CreditCard, HelpCircle, CheckCircle2, AlertCircle } from 'lucide-react';
import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const PaymentPage = () => {
  const { paymentId } = useParams();
  const navigate = useNavigate();
  const [paymentInfo, setPaymentInfo] = useState(null);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [formData, setFormData] = useState({
    cardNumber: '',
    expiryMonth: '',
    expiryYear: '',
    cvv: '',
    cardholderName: ''
  });
  const [errors, setErrors] = useState({});
  const [showTooltip, setShowTooltip] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [selectedBank, setSelectedBank] = useState('mcb');

  // Format amount with comma for Mauritius format (0000,00)
  const formatAmount = (amount) => {
    const num = parseFloat(amount);
    return num.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  };

  useEffect(() => {
    // Load payment info from localStorage
    const stored = localStorage.getItem('paymentLinks');
    if (stored) {
      const links = JSON.parse(stored);
      const payment = links.find(l => l.id === paymentId);
      if (payment) {
        setPaymentInfo(payment);
      }
    }
  }, [paymentId]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    // Clear error for this field
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    // Card number validation (basic)
    if (!formData.cardNumber.trim()) {
      newErrors.cardNumber = 'Please enter card number';
    } else if (formData.cardNumber.replace(/\s/g, '').length < 13) {
      newErrors.cardNumber = 'Card number must be at least 13 digits';
    }

    // Cardholder name validation
    if (!formData.cardholderName.trim()) {
      newErrors.cardholderName = 'Please enter cardholder name';
    }

    // Expiry month validation
    if (!formData.expiryMonth.trim()) {
      newErrors.expiryMonth = 'Please enter month';
    } else if (!/^\d{2}$/.test(formData.expiryMonth)) {
      newErrors.expiryMonth = 'Month must be 2 digits';
    } else if (parseInt(formData.expiryMonth) < 1 || parseInt(formData.expiryMonth) > 12) {
      newErrors.expiryMonth = 'Invalid month';
    }

    // Expiry year validation
    if (!formData.expiryYear.trim()) {
      newErrors.expiryYear = 'Please enter year';
    } else if (!/^\d{2}$/.test(formData.expiryYear)) {
      newErrors.expiryYear = 'Year must be 2 digits';
    }

    // CVV validation
    if (!formData.cvv.trim()) {
      newErrors.cvv = 'Please enter CVV';
    } else if (!/^\d{3,4}$/.test(formData.cvv)) {
      newErrors.cvv = 'CVV must be 3 or 4 digits';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setIsProcessing(true);
    
    try {
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Update payment status
      const stored = localStorage.getItem('paymentLinks');
      if (stored) {
        const links = JSON.parse(stored);
        const updatedLinks = links.map(l => 
          l.id === paymentId ? { ...l, status: 'Completed' } : l
        );
        localStorage.setItem('paymentLinks', JSON.stringify(updatedLinks));
      }
      
      setShowConfirmation(true);
    } catch (error) {
      setErrors({ submit: 'Payment processing failed. Please try again.' });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    setFormData({
      cardNumber: '',
      expiryMonth: '',
      expiryYear: '',
      cvv: '',
      cardholderName: ''
    });
    setErrors({});
  };

  const formatCardNumber = (value) => {
    const v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
    const matches = v.match(/\d{4,16}/g);
    const match = (matches && matches[0]) || '';
    const parts = [];

    for (let i = 0, len = match.length; i < len; i += 4) {
      parts.push(match.substring(i, i + 4));
    }

    if (parts.length) {
      return parts.join(' ');
    } else {
      return value;
    }
  };

  if (!paymentInfo) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
            <CardTitle className="text-2xl">Payment Link Not Found</CardTitle>
            <CardDescription>This payment link is invalid or has expired.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => navigate('/')} className="w-full">
              Go to Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (showConfirmation) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-2xl shadow-xl">
          <CardHeader className="text-center pb-4">
            <div className="flex justify-center mb-4">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
                <CheckCircle2 className="w-10 h-10 text-green-600" />
              </div>
            </div>
            <CardTitle className="text-2xl text-green-600">Payment Successful!</CardTitle>
            <CardDescription className="text-base mt-2">
              Your transaction has been processed successfully.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="bg-gray-50 rounded-lg p-6 space-y-4">
              <h3 className="font-semibold text-lg mb-4 text-gray-800">Transaction Details</h3>
              
              <div className="flex justify-between items-center py-2 border-b">
                <span className="text-gray-600 font-medium">Order Description</span>
                <span className="text-gray-900 font-semibold">{paymentInfo.orderNumber}</span>
              </div>
              
              <div className="flex justify-between items-center py-2 border-b">
                <span className="text-gray-600 font-medium">Transaction Amount</span>
                <span className="text-gray-900 font-semibold text-lg">
                  {paymentInfo.currency} {formatAmount(paymentInfo.amount)}
                </span>
              </div>
              
              <div className="flex justify-between items-center py-2 border-b">
                <span className="text-gray-600 font-medium">Merchant Reference</span>
                <span className="text-gray-900 font-semibold">{paymentInfo.reference}</span>
              </div>
              
              <div className="flex justify-between items-center py-2">
                <span className="text-gray-600 font-medium">Payment Method</span>
                <span className="text-gray-900 font-semibold flex items-center gap-2">
                  <CreditCard className="w-4 h-4" />
                  Card ending in {formData.cardNumber.slice(-4)}
                </span>
              </div>
            </div>

            <div className="flex gap-3">
              <Button 
                onClick={() => window.print()} 
                variant="outline" 
                className="flex-1"
              >
                Print Receipt
              </Button>
              <Button 
                onClick={() => navigate('/')} 
                className="flex-1 bg-green-600 hover:bg-green-700"
              >
                Back to Dashboard
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex justify-center mb-6">
            <img 
              src="/chronopost-logo.jpg" 
              alt="Chronopost Mauritius Ltd" 
              className="h-24 w-auto object-contain"
            />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Secure Payment</h1>
          <div className="flex items-center justify-center gap-2">
            <p className="text-gray-600">Powered by</p>
            <img 
              src="https://upload.wikimedia.org/wikipedia/commons/5/5e/Visa_Inc._logo.svg" 
              alt="VISA" 
              className="h-6"
            />
          </div>
        </div>

        {/* Payment Info */}
        <Card className="mb-6 shadow-lg">
          <CardContent className="pt-6">
            <div className="bg-blue-50 rounded-lg p-4 mb-4">
              <p className="text-gray-700 leading-relaxed">
                <span className="font-semibold">{paymentInfo.clientFirstName} {paymentInfo.clientLastName}.</span> By entering and submitting your details below, 
                you are paying <span className="font-bold text-blue-700">{paymentInfo.currency} {formatAmount(paymentInfo.amount)}</span> to{' '}
                <span className="font-semibold">Chronopost Mauritius Ltd</span> with reference{' '}
                <span className="font-mono text-sm bg-white px-2 py-1 rounded">{paymentInfo.reference}</span>.
              </p>
            </div>
            
            <div className="flex items-center gap-2 text-sm">
              <span className="font-semibold text-gray-700">Order Description:</span>
              <span className="text-gray-900 font-mono">{paymentInfo.orderName}</span>
            </div>
          </CardContent>
        </Card>

        {/* Payment Form */}
        <Card className="shadow-xl">
          <CardHeader>
            <CardTitle className="text-2xl text-center">Card Payment</CardTitle>
            <CardDescription className="text-center">Enter your card details to complete the payment</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {errors.submit && (
                <Alert variant="destructive">
                  <AlertDescription>{errors.submit}</AlertDescription>
                </Alert>
              )}

              {/* Cardholder Name */}
              <div className="space-y-2">
                <Label htmlFor="cardholderName" className="text-base">
                  Cardholder Name <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="cardholderName"
                  name="cardholderName"
                  placeholder="John Doe"
                  value={formData.cardholderName}
                  onChange={handleInputChange}
                  className={errors.cardholderName ? 'border-red-500' : ''}
                />
                {errors.cardholderName && (
                  <p className="text-sm text-red-500">{errors.cardholderName}</p>
                )}
              </div>

              {/* Card Number */}
              <div className="space-y-2">
                <Label htmlFor="cardNumber" className="text-base">
                  Card Number <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="cardNumber"
                  name="cardNumber"
                  placeholder="1234 5678 9012 3456"
                  value={formData.cardNumber}
                  onChange={(e) => {
                    const formatted = formatCardNumber(e.target.value);
                    setFormData(prev => ({ ...prev, cardNumber: formatted }));
                    if (errors.cardNumber) {
                      setErrors(prev => ({ ...prev, cardNumber: '' }));
                    }
                  }}
                  maxLength={19}
                  className={errors.cardNumber ? 'border-red-500' : ''}
                />
                {errors.cardNumber && (
                  <p className="text-sm text-red-500">{errors.cardNumber}</p>
                )}
              </div>

              {/* Expiry Date and CVV */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Expiry Month */}
                <div className="space-y-2">
                  <Label htmlFor="expiryMonth" className="text-base">
                    Expiry Month <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="expiryMonth"
                    name="expiryMonth"
                    placeholder="MM"
                    value={formData.expiryMonth}
                    onChange={handleInputChange}
                    maxLength={2}
                    className={errors.expiryMonth ? 'border-red-500' : ''}
                  />
                  {errors.expiryMonth && (
                    <p className="text-sm text-red-500">{errors.expiryMonth}</p>
                  )}
                </div>

                {/* Expiry Year */}
                <div className="space-y-2">
                  <Label htmlFor="expiryYear" className="text-base">
                    Expiry Year <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="expiryYear"
                    name="expiryYear"
                    placeholder="YY"
                    value={formData.expiryYear}
                    onChange={handleInputChange}
                    maxLength={2}
                    className={errors.expiryYear ? 'border-red-500' : ''}
                  />
                  {errors.expiryYear && (
                    <p className="text-sm text-red-500">{errors.expiryYear}</p>
                  )}
                </div>

                {/* CVV */}
                <div className="space-y-2 relative">
                  <div className="flex items-center gap-2">
                    <Label htmlFor="cvv" className="text-base">
                      CVV <span className="text-red-500">*</span>
                    </Label>
                    <div 
                      className="relative"
                      onMouseEnter={() => setShowTooltip(true)}
                      onMouseLeave={() => setShowTooltip(false)}
                    >
                      <HelpCircle className="w-4 h-4 text-gray-400 cursor-help" />
                      {showTooltip && (
                        <div className="absolute z-10 w-64 p-3 bg-gray-900 text-white text-xs rounded-lg shadow-lg -top-2 left-6">
                          Last 3 digits on the back of your card. For American Express, it's the 4-digit number on the front.
                        </div>
                      )}
                    </div>
                  </div>
                  <Input
                    id="cvv"
                    name="cvv"
                    placeholder="123"
                    type="password"
                    value={formData.cvv}
                    onChange={handleInputChange}
                    maxLength={4}
                    className={errors.cvv ? 'border-red-500' : ''}
                  />
                  {errors.cvv && (
                    <p className="text-sm text-red-500">{errors.cvv}</p>
                  )}
                </div>
              </div>

              {/* Buttons */}
              <div className="flex flex-col gap-3 pt-4">
                <Button 
                  type="submit" 
                  className="w-full bg-blue-500 hover:bg-blue-600 h-12 text-base"
                  disabled={isProcessing}
                >
                  {isProcessing ? 'Processing...' : 'Submit'}
                </Button>
                <Button 
                  type="button" 
                  onClick={handleReset}
                  className="w-full bg-blue-500 hover:bg-blue-600 h-12 text-base"
                  disabled={isProcessing}
                >
                  Reset
                </Button>
                <Button 
                  type="button" 
                  onClick={() => navigate('/')}
                  className="w-full bg-blue-500 hover:bg-blue-600 h-12 text-base"
                  disabled={isProcessing}
                >
                  Cancel
                </Button>
              </div>

              {/* Footer */}
              <div className="flex items-center justify-between pt-4 border-t">
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <span className="text-red-500 font-bold">*</span>
                  <span>Required fields</span>
                </div>
                <div className="flex items-center gap-3">
                  <img 
                    src="https://upload.wikimedia.org/wikipedia/commons/5/5e/Visa_Inc._logo.svg" 
                    alt="Visa" 
                    className="h-8"
                  />
                  <img 
                    src="https://upload.wikimedia.org/wikipedia/commons/2/2a/Mastercard-logo.svg" 
                    alt="Mastercard" 
                    className="h-8"
                  />
                </div>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Security Notice */}
        <div className="mt-6 text-center text-sm text-gray-500">
          <p>🔒 Your payment information is encrypted and secure</p>
        </div>
      </div>
    </div>
  );
};

export default PaymentPage;