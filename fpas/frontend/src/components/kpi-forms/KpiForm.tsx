import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

// Generalized KPI Form component
export default function KpiForm({ kpiCode, kpiName, formulaType, onSubmit }: any) {
  const [data, setData] = useState<any>({});
  const [files, setFiles] = useState<File[]>([]);

  const handleInputChange = (field: string, value: string | number) => {
    setData((prev: any) => ({ ...prev, [field]: value }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFiles(Array.from(e.target.files));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({ kpiCode, dataInput: data, files });
  };

  return (
    <Card className="mb-4">
      <CardHeader>
        <CardTitle className="text-lg">{kpiCode} - {kpiName}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          
          {/* Render inputs based on formula type (simplified generic strategy) */}
          {formulaType === 'SLAB' && (
            <div className="space-y-2">
              <Label>Percentage / Value</Label>
              <Input 
                type="number" 
                onChange={(e) => handleInputChange('completionPct', parseFloat(e.target.value))} 
                required 
              />
            </div>
          )}

          {formulaType === 'COUNT_MULTIPLY' && (
            <div className="space-y-2">
              <Label>Count (No. of activities/sessions)</Label>
              <Input 
                type="number" 
                onChange={(e) => handleInputChange('countField', parseInt(e.target.value))} 
                required 
              />
            </div>
          )}

          {/* Fallback for complex arrays */}
          {(formulaType.includes('WEIGHTED') || formulaType.includes('COMPOSITE')) && (
            <div className="space-y-2 text-sm text-muted-foreground p-4 border rounded-md bg-slate-50">
              <p>This is a complex KPI expecting tabular entry. (Table Grid UI Mock)</p>
              <Input 
                type="number" 
                placeholder="Composite proxy value"
                onChange={(e) => handleInputChange('mockField', parseFloat(e.target.value))} 
              />
            </div>
          )}

          {/* Evidence Upload */}
          <div className="mt-4 p-4 border rounded bg-blue-50/50">
            <Label>Evidence Files (Required if claiming points)</Label>
            <Input type="file" multiple onChange={handleFileChange} className="mt-2" />
          </div>

          <Button type="submit">Save KPI Data</Button>
        </form>
      </CardContent>
    </Card>
  );
}
