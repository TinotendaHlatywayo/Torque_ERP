<?php

namespace App\Http\Requests;

use App\Models\Branch;
use App\Support\Permissions;
use App\Support\RoleCatalogue;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateBranchUserRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $permissions = $this->input('permissions');

        if (is_array($permissions)) {
            $this->merge([
                'permissions' => array_values(array_unique($permissions)),
            ]);
        }
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'role' => ['required', 'string', function (string $attribute, mixed $value, \Closure $fail): void {
                $branch = $this->route('branch');

                if ($branch instanceof Branch && ! RoleCatalogue::exists($branch->id, (string) $value)) {
                    $fail('The selected role does not exist in this branch.');
                }
            }],
            'permissions' => ['sometimes', 'array'],
            'permissions.*' => ['string', Rule::in(Permissions::branch())],
            'revoked_permissions' => ['sometimes', 'array'],
            'revoked_permissions.*' => ['string', Rule::in(Permissions::branch())],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }
}
