import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Alert, AlertDescription } from '../components/ui/alert';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { CreditCard, Upload, Download, FileText, Copy, ExternalLink, Mail } from 'lucide-react';
import { useToast } from '../hooks/use-toast';
import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Dashboard = () => {
  const { toast } = useToast();
  const [formData, setFormData] = useState({
    orderName: '',
    orderNumber: '',
    amount: '',
    currency: 'Rs',
    clientFirstName: '',
    clientLastName: '',
    clientEmail: ''
  });
  const [errors, setErrors] = useState({});
  const [paymentLinks, setPaymentLinks] = useState([]);
  const [isGenerating, setIsGenerating] = useState(false);

  // Format amount with comma for Mauritius format (0000,00)
  const formatAmount = (amount) => {
    const num = parseFloat(amount);
    return num.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  };

  useEffect(() => {
    loadPaymentLinks();
  }, []);

  const loadPaymentLinks = () => {
    // Load from localStorage for now
    const stored = localStorage.getItem('paymentLinks');
    if (stored) {
      setPaymentLinks(JSON.parse(stored));
    }
  };

  const savePaymentLinks = (links) => {
    localStorage.setItem('paymentLinks', JSON.stringify(links));
    setPaymentLinks(links);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const handleCurrencyChange = (value) => {
    setFormData(prev => ({ ...prev, currency: value }));
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.orderName.trim()) {
      newErrors.orderName = 'Please enter order name';
    }

    if (!formData.orderNumber.trim()) {
      newErrors.orderNumber = 'Please enter order number';
    }

    if (!formData.amount.trim()) {
      newErrors.amount = 'Please enter amount';
    } else {
      // Convert comma to dot for validation
      const amountValue = parseFloat(formData.amount.replace(',', '.').replace(/\s/g, ''));
      if (isNaN(amountValue) || amountValue <= 0) {
        newErrors.amount = 'Please enter a valid amount (format: 0000,00)';
      }
    }

    if (!formData.clientFirstName.trim()) {
      newErrors.clientFirstName = 'Please enter client first name';
    }

    if (!formData.clientLastName.trim()) {
      newErrors.clientLastName = 'Please enter client last name';
    }

    if (!formData.clientEmail.trim()) {
      newErrors.clientEmail = 'Please enter client email';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.clientEmail)) {
      newErrors.clientEmail = 'Please enter a valid email';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleGenerateLink = async () => {
    if (!validateForm()) {
      toast({
        title: "Validation Error",
        description: "Please fill all required fields correctly.",
        variant: "destructive"
      });
      return;
    }

    setIsGenerating(true);

    try {
      // Generate unique ID
      const paymentId = `PAY-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      const paymentLink = `${window.location.origin}/payment/${paymentId}`;
      
      // Normalize amount for storage (keep comma format)
      const normalizedAmount = formData.amount.replace(/\s/g, '');
      
      const newPayment = {
        id: paymentId,
        ...formData,
        amount: normalizedAmount,
        link: paymentLink,
        status: 'Pending',
        createdAt: new Date().toISOString(),
        reference: `MRU-INV${Math.floor(Math.random() * 1000000000)}`
      };

      const updatedLinks = [...paymentLinks, newPayment];
      savePaymentLinks(updatedLinks);

      // Automatically send email after generating link
      const emailResponse = await axios.post(`${API}/send-payment-email`, {
        recipient_email: formData.clientEmail,
        order_name: formData.orderName,
        order_number: formData.orderNumber,
        amount: normalizedAmount,
        currency: formData.currency,
        client_first_name: formData.clientFirstName,
        client_last_name: formData.clientLastName,
        payment_link: paymentLink,
        reference: newPayment.reference
      });

      if (emailResponse.data.success) {
        toast({
          title: "Success!",
          description: "Payment link generated and email sent successfully!",
        });
      } else {
        toast({
          title: "Link Generated",
          description: "Payment link created but email failed to send. You can resend it from the table below.",
          variant: "destructive"
        });
      }

      // Reset form
      setFormData({
        orderName: '',
        orderNumber: '',
        amount: '',
        currency: 'Rs',
        clientFirstName: '',
        clientLastName: '',
        clientEmail: ''
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to generate payment link.",
        variant: "destructive"
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleImportCSV = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target.result;
        const lines = text.split('\n');
        const headers = lines[0].split(',').map(h => h.trim());
        
        const newPayments = [];
        for (let i = 1; i < lines.length; i++) {
          if (!lines[i].trim()) continue;
          
          const values = lines[i].split(',').map(v => v.trim());
          const paymentId = `PAY-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
          const paymentLink = `${window.location.origin}/payment/${paymentId}`;
          
          const payment = {
            id: paymentId,
            orderName: values[0] || '',
            orderNumber: values[1] || '',
            amount: values[2] || '',
            currency: values[3] || 'Rs',
            clientFirstName: values[4] || '',
            clientLastName: values[5] || '',
            clientEmail: values[6] || '',
            link: paymentLink,
            status: 'Pending',
            createdAt: new Date().toISOString(),
            reference: `MRU-INV${Math.floor(Math.random() * 1000000000)}`
          };
          newPayments.push(payment);
        }

        const updatedLinks = [...paymentLinks, ...newPayments];
        savePaymentLinks(updatedLinks);

        toast({
          title: "Import Successful!",
          description: `${newPayments.length} payment links imported from CSV.`,
        });
      } catch (error) {
        toast({
          title: "Import Failed",
          description: "Error reading CSV file. Please check the format.",
          variant: "destructive"
        });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleExportCSV = () => {
    if (paymentLinks.length === 0) {
      toast({
        title: "No Data",
        description: "No payment links to export.",
        variant: "destructive"
      });
      return;
    }

    const headers = ['Order Name', 'Order Number', 'Amount', 'Currency', 'Client First Name', 'Client Last Name', 'Client Email', 'Payment Link', 'Status', 'Reference', 'Created At'];
    const csvContent = [
      headers.join(','),
      ...paymentLinks.map(link => [
        link.orderName,
        link.orderNumber,
        link.amount,
        link.currency,
        link.clientFirstName,
        link.clientLastName,
        link.clientEmail,
        link.link,
        link.status,
        link.reference,
        new Date(link.createdAt).toLocaleString()
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `payment-links-${Date.now()}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);

    toast({
      title: "Export Successful!",
      description: "Payment links exported to CSV.",
    });
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copied!",
      description: "Payment link copied to clipboard.",
    });
  };

  const sendEmail = async (payment) => {
    try {
      const response = await axios.post(`${API}/send-payment-email`, {
        recipient_email: payment.clientEmail,
        order_name: payment.orderName,
        order_number: payment.orderNumber,
        amount: payment.amount,
        currency: payment.currency,
        client_first_name: payment.clientFirstName,
        client_last_name: payment.clientLastName,
        payment_link: payment.link,
        reference: payment.reference
      });

      if (response.data.success) {
        toast({
          title: "Email Sent!",
          description: `Payment link sent successfully to ${payment.clientEmail}`,
        });
      } else {
        toast({
          title: "Email Failed",
          description: response.data.error || "Failed to send email",
          variant: "destructive"
        });
      }
    } catch (error) {
      toast({
        title: "Email Error",
        description: error.response?.data?.error || "Failed to send email. Please check SMTP configuration.",
        variant: "destructive"
      });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 py-8 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex justify-center mb-6">
            <img 
              src="/chronopost-logo.jpg" 
              alt="Chronopost Mauritius Ltd" 
              className="h-24 w-auto object-contain"
            />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Payment Link Generator</h1>
          <p className="text-gray-600">Create and manage payment links for your customers</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Form Section */}
          <div className="lg:col-span-2">
            <Card className="shadow-xl">
              <CardHeader>
                <CardTitle className="text-2xl">Payment Information</CardTitle>
                <CardDescription>Fill in the details to generate a payment link</CardDescription>
              </CardHeader>
              <CardContent>
                <form className="space-y-4">
                  {/* Order Name */}
                  <div className="space-y-2">
                    <Label htmlFor="orderName">
                      Order Name <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="orderName"
                      name="orderName"
                      placeholder="Ex: Web Development Service"
                      value={formData.orderName}
                      onChange={handleInputChange}
                      className={errors.orderName ? 'border-red-500' : ''}
                    />
                    {errors.orderName && (
                      <p className="text-sm text-red-500">{errors.orderName}</p>
                    )}
                  </div>

                  {/* Order Number */}
                  <div className="space-y-2">
                    <Label htmlFor="orderNumber">
                      Order Number <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="orderNumber"
                      name="orderNumber"
                      placeholder="Ex: ORD-2025-001"
                      value={formData.orderNumber}
                      onChange={handleInputChange}
                      className={errors.orderNumber ? 'border-red-500' : ''}
                    />
                    {errors.orderNumber && (
                      <p className="text-sm text-red-500">{errors.orderNumber}</p>
                    )}
                  </div>

                  {/* Amount and Currency */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="amount">
                        Amount <span className="text-red-500">*</span>
                      </Label>
                      <Input
                        id="amount"
                        name="amount"
                        type="text"
                        placeholder="0,00"
                        value={formData.amount}
                        onChange={(e) => {
                          // Allow only numbers, comma and space
                          const value = e.target.value.replace(/[^0-9,\s]/g, '');
                          setFormData(prev => ({ ...prev, amount: value }));
                          if (errors.amount) {
                            setErrors(prev => ({ ...prev, amount: '' }));
                          }
                        }}
                        className={errors.amount ? 'border-red-500' : ''}
                      />
                      {errors.amount && (
                        <p className="text-sm text-red-500">{errors.amount}</p>
                      )}
                      <p className="text-xs text-gray-500">Format: 0000,00 (utilisez une virgule)</p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="currency">
                        Currency <span className="text-red-500">*</span>
                      </Label>
                      <Select value={formData.currency} onValueChange={handleCurrencyChange}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Rs">Rs (Maurice)</SelectItem>
                          <SelectItem value="EUR">EUR (€)</SelectItem>
                          <SelectItem value="USD">USD ($)</SelectItem>
                          <SelectItem value="GBP">GBP (£)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Client First and Last Name */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="clientFirstName">
                        Client First Name <span className="text-red-500">*</span>
                      </Label>
                      <Input
                        id="clientFirstName"
                        name="clientFirstName"
                        placeholder="David"
                        value={formData.clientFirstName}
                        onChange={handleInputChange}
                        className={errors.clientFirstName ? 'border-red-500' : ''}
                      />
                      {errors.clientFirstName && (
                        <p className="text-sm text-red-500">{errors.clientFirstName}</p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="clientLastName">
                        Client Last Name <span className="text-red-500">*</span>
                      </Label>
                      <Input
                        id="clientLastName"
                        name="clientLastName"
                        placeholder="Cartier"
                        value={formData.clientLastName}
                        onChange={handleInputChange}
                        className={errors.clientLastName ? 'border-red-500' : ''}
                      />
                      {errors.clientLastName && (
                        <p className="text-sm text-red-500">{errors.clientLastName}</p>
                      )}
                    </div>
                  </div>

                  {/* Client Email */}
                  <div className="space-y-2">
                    <Label htmlFor="clientEmail">
                      Client Email <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="clientEmail"
                      name="clientEmail"
                      type="email"
                      placeholder="client@example.com"
                      value={formData.clientEmail}
                      onChange={handleInputChange}
                      className={errors.clientEmail ? 'border-red-500' : ''}
                    />
                    {errors.clientEmail && (
                      <p className="text-sm text-red-500">{errors.clientEmail}</p>
                    )}
                  </div>

                  {/* Generate Button */}
                  <Button 
                    type="button"
                    onClick={handleGenerateLink}
                    className="w-full bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 h-12 text-base"
                    disabled={isGenerating}
                  >
                    {isGenerating ? 'Generating...' : 'Generate Payment Link'}
                  </Button>

                  <p className="text-sm text-gray-500 flex items-center gap-2">
                    <span className="text-red-500 font-bold">*</span>
                    <span>Required fields</span>
                  </p>
                </form>
              </CardContent>
            </Card>
          </div>

          {/* Actions Section */}
          <div className="lg:col-span-1 space-y-6">
            {/* Import/Export Card */}
            <Card className="shadow-xl">
              <CardHeader>
                <CardTitle className="text-lg">Import/Export</CardTitle>
                <CardDescription>Manage payment links in bulk</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <input
                    type="file"
                    accept=".csv"
                    onChange={handleImportCSV}
                    className="hidden"
                    id="csv-upload"
                  />
                  <Label htmlFor="csv-upload">
                    <Button 
                      type="button"
                      variant="outline"
                      className="w-full"
                      onClick={() => document.getElementById('csv-upload').click()}
                    >
                      <Upload className="w-4 h-4 mr-2" />
                      Import CSV
                    </Button>
                  </Label>
                </div>

                <Button 
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={handleExportCSV}
                >
                  <Download className="w-4 h-4 mr-2" />
                  Export CSV
                </Button>

                <div className="pt-4 border-t">
                  <p className="text-xs text-gray-500 mb-2">CSV Format:</p>
                  <code className="text-xs bg-gray-100 p-2 rounded block">
                    OrderName,OrderNumber,Amount,Currency,FirstName,LastName,Email
                  </code>
                </div>
              </CardContent>
            </Card>

            {/* Stats Card */}
            <Card className="shadow-xl">
              <CardHeader>
                <CardTitle className="text-lg">Statistics</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Total Links</span>
                    <span className="text-2xl font-bold text-blue-600">{paymentLinks.length}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Pending</span>
                    <span className="text-lg font-semibold text-orange-600">
                      {paymentLinks.filter(l => l.status === 'Pending').length}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Completed</span>
                    <span className="text-lg font-semibold text-green-600">
                      {paymentLinks.filter(l => l.status === 'Completed').length}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Payment Links Table */}
        <Card className="mt-6 shadow-xl">
          <CardHeader>
            <CardTitle className="text-xl">Generated Payment Links</CardTitle>
            <CardDescription>View and manage all generated payment links</CardDescription>
          </CardHeader>
          <CardContent>
            {paymentLinks.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <FileText className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                <p>No payment links generated yet.</p>
                <p className="text-sm">Create your first payment link using the form above.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Order</TableHead>
                      <TableHead>Client</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Created</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paymentLinks.map((link) => (
                      <TableRow key={link.id}>
                        <TableCell>
                          <div>
                            <div className="font-medium">{link.orderName}</div>
                            <div className="text-sm text-gray-500">{link.orderNumber}</div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div>
                            <div className="font-medium">{link.clientFirstName} {link.clientLastName}</div>
                            <div className="text-sm text-gray-500">{link.clientEmail}</div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="font-semibold">{link.currency} {formatAmount(link.amount)}</span>
                        </TableCell>
                        <TableCell>
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                            link.status === 'Pending' ? 'bg-orange-100 text-orange-700' : 'bg-green-100 text-green-700'
                          }`}>
                            {link.status}
                          </span>
                        </TableCell>
                        <TableCell className="text-sm text-gray-500">
                          {new Date(link.createdAt).toLocaleDateString()}
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => sendEmail(link)}
                              title="Send email"
                              className="bg-blue-50 hover:bg-blue-100"
                            >
                              <Mail className="w-4 h-4 text-blue-600" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => copyToClipboard(link.link)}
                              title="Copy link"
                            >
                              <Copy className="w-4 h-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => window.open(link.link, '_blank')}
                              title="Open link"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;