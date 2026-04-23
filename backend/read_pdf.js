const fs = require('fs');
const pdf = require('pdf-parse');

const dataBuffer = fs.readFileSync('C:\\Users\\taylo\\Downloads\\BACK-END OTIMIZADO FAROL DIGITAL.pdf');

pdf(dataBuffer).then(function(data) {
  fs.writeFileSync('pdf_output.txt', data.text);
  console.log('PDF parsed and saved to pdf_output.txt');
}).catch(function(error) {
  console.error('Error parsing PDF:', error);
});
